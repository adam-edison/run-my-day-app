import { assertEvent, assign, setup } from 'xstate';

import { listMissingTexts, listUnusedTexts } from './speech-preparation-state.helpers';
import type {
  SpeechPorts,
  SpeechPreparationContext,
  SpeechPreparationMachineTypes,
  SpeechPreparationPieceInput,
} from './speech-preparation.domain';
import {
  createCheckRequest,
  createSpeechRequest,
  createVoiceRequest,
} from './speech-requests.helpers';

const VOICE_REST_MILLISECONDS = 60_000;

const nothingPrepared: SpeechPreparationContext = {
  texts: null,
  lengths: new Map(),
  refusedTexts: new Set(),
  download: null,
};

export function createSpeechPreparationMachine(ports: SpeechPorts) {
  return setup({
    types: {} as SpeechPreparationMachineTypes,
    actors: {
      check: createCheckRequest(ports),
      openVoice: createVoiceRequest(ports),
      prepareText: createSpeechRequest(ports),
    },
    delays: { voiceRest: VOICE_REST_MILLISECONDS },
    guards: {
      isVoiceOnDevice: ({ event }) => event.type === 'checked' && event.isVoiceOnDevice,
      isEverythingPrepared: ({ context }) => listMissingTexts(context).length === 0,
      isTextMissing: ({ context }) => listMissingTexts(context).length > 0,
    },
    actions: {
      forgetAll: assign(nothingPrepared),
      closeVoice: () => ports.voice.close(),
      recordTexts: assign(toTextContents),
      recordCheck: assign(toCheckContents),
      recordDownload: assign(toDownloadContents),
      clearDownload: assign({ download: null }),
      recordSpeech: assign(toSpeechContents),
      recordRefusal: assign(toRefusalContents),
      removeUnused: ({ context }) => removeUnused(ports, context),
      forgetUnused: assign(toUsedContents),
    },
  }).createMachine({
    context: nothingPrepared,
    initial: 'closed',
    on: {
      closed: { target: '.closed', actions: ['closeVoice', 'forgetAll'] },
      textsChanged: { actions: 'recordTexts' },
    },
    states: {
      closed: { on: { opened: 'checking' } },
      checking: {
        invoke: { src: 'check' },
        on: {
          checked: [
            { guard: 'isVoiceOnDevice', target: 'resting', actions: 'recordCheck' },
            { target: 'downloading', actions: 'recordCheck' },
          ],
        },
      },
      downloading: {
        entry: 'clearDownload',
        exit: 'clearDownload',
        invoke: { src: 'openVoice' },
        on: {
          downloaded: { actions: 'recordDownload' },
          voiceOpened: 'speaking',
          voiceFailed: 'failed',
        },
      },
      failed: { on: { retried: 'downloading' } },
      startFailed: { on: { retried: 'opening' } },
      resting: {
        entry: ['removeUnused', 'forgetUnused'],
        always: { guard: 'isTextMissing', target: 'opening' },
        after: { voiceRest: { actions: 'closeVoice' } },
        on: { textsChanged: { target: 'resting', reenter: true, actions: 'recordTexts' } },
      },
      opening: {
        invoke: { src: 'openVoice' },
        on: { voiceOpened: 'speaking', voiceFailed: 'startFailed' },
      },
      speaking: {
        always: { guard: 'isEverythingPrepared', target: 'resting' },
        invoke: { src: 'prepareText', input: toNextText },
        on: {
          spoken: { target: 'speaking', reenter: true, actions: 'recordSpeech' },
          speechRefused: { target: 'speaking', reenter: true, actions: 'recordRefusal' },
        },
      },
    },
  });
}

function toNextText({ context }: SpeechPreparationPieceInput): string {
  const [text = ''] = listMissingTexts(context);
  return text;
}

function toTextContents({ event }: SpeechPreparationPieceInput) {
  assertEvent(event, 'textsChanged');
  return { texts: event.texts };
}

function toCheckContents({ event }: SpeechPreparationPieceInput) {
  assertEvent(event, 'checked');
  return { lengths: event.lengths };
}

function toDownloadContents({ event }: SpeechPreparationPieceInput) {
  assertEvent(event, 'downloaded');
  return { download: event.download };
}

function toSpeechContents({ context, event }: SpeechPreparationPieceInput) {
  assertEvent(event, 'spoken');
  return { lengths: new Map(context.lengths).set(event.text, event.milliseconds) };
}

function toRefusalContents({ context, event }: SpeechPreparationPieceInput) {
  assertEvent(event, 'speechRefused');
  return { refusedTexts: new Set(context.refusedTexts).add(event.text) };
}

function toUsedContents({ context }: SpeechPreparationPieceInput) {
  const unused = listUnusedTexts(context);
  const unusedTexts = new Set(unused);
  const used = [...context.lengths].filter(([text]) => !unusedTexts.has(text));
  return { lengths: new Map(used) };
}

function removeUnused({ speechStore }: SpeechPorts, context: SpeechPreparationContext): void {
  const unused = listUnusedTexts(context);

  if (unused.length > 0) {
    void speechStore.remove(unused).catch(() => undefined);
  }
}
