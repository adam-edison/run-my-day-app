import { assign, enqueueActions, setup } from 'xstate';

import {
  hasRoom,
  toCheckContents,
  toDownloadContents,
  toEmptyContents,
  toKeptLengths,
  toMadeContents,
  toRefusalContents,
  toSavedContents,
  toSizeContents,
  toSpaceLimitContents,
  toTextContents,
  toVoiceContents,
} from './speech-contents.helpers';
import type {
  SaveRequestInput,
  SpeechPorts,
  SpeechPreparationMachineTypes,
  SpeechPreparationPieceInput,
} from './speech-preparation.domain';
import {
  createCheckRequest,
  createSaveRequest,
  createSpeechRequest,
  createVoiceRequest,
} from './speech-requests.helpers';
import { listNextTextToPrepare, listTextsToRemove } from './speech-space.helpers';

const VOICE_REST_MILLISECONDS = 60_000;

export function createSpeechPreparationMachine(ports: SpeechPorts) {
  const { voice, speechStore } = ports;

  return setup({
    types: {} as SpeechPreparationMachineTypes,
    actors: {
      check: createCheckRequest(ports),
      openVoice: createVoiceRequest(ports),
      prepareText: createSpeechRequest(ports),
      saveSpeech: createSaveRequest(ports),
    },
    delays: { voiceRest: VOICE_REST_MILLISECONDS },
    guards: {
      isVoiceOnDevice: ({ event }) => event.type === 'checked' && event.isVoiceOnDevice,
      isNothingToPrepare: ({ context }) => listNextTextToPrepare(context).length === 0,
      isTextToPrepare: ({ context }) => listNextTextToPrepare(context).length > 0,
      hasRoom,
    },
    actions: {
      forgetAll: assign(({ context }) => toEmptyContents(context)),
      closeVoice: () => voice.close(),
      recordTexts: assign(toTextContents),
      recordSpaceLimit: assign(toSpaceLimitContents),
      recordCheck: assign(toCheckContents),
      recordDownload: assign(toDownloadContents),
      clearDownload: assign({ download: null }),
      recordVoice: assign(toVoiceContents),
      recordMade: assign(toMadeContents),
      recordSize: assign(toSizeContents),
      recordSaved: assign(toSavedContents),
      recordRefusal: assign(toRefusalContents),
      removeSurplus: enqueueActions(({ context, enqueue }) => {
        const surplus = listTextsToRemove(context);

        if (surplus.length > 0) {
          enqueue.assign({ lengths: toKeptLengths(context.lengths, surplus) });
          enqueue(() => void speechStore.remove(surplus).catch(() => undefined));
        }
      }),
    },
  }).createMachine({
    context: ({ input }) => toEmptyContents({ ...input, fullVoiceBytes: voice.fullBytes }),
    initial: 'closed',
    on: {
      closed: { target: '.closed', actions: ['closeVoice', 'forgetAll'] },
      textsChanged: { actions: ['recordTexts', 'removeSurplus'] },
      spaceLimitChanged: { actions: ['recordSpaceLimit', 'removeSurplus'] },
    },
    states: {
      closed: { on: { opened: 'checking' } },
      checking: {
        invoke: { src: 'check' },
        on: {
          checked: [
            {
              guard: 'isVoiceOnDevice',
              target: 'resting',
              actions: ['recordCheck', 'removeSurplus'],
            },
            { target: 'downloading', actions: ['recordCheck', 'removeSurplus'] },
          ],
        },
      },
      downloading: {
        entry: 'clearDownload',
        exit: 'clearDownload',
        invoke: { src: 'openVoice' },
        on: {
          downloaded: { actions: 'recordDownload' },
          voiceOpened: { target: 'speaking', actions: 'recordVoice' },
          voiceFailed: { target: 'failed', actions: 'recordVoice' },
        },
      },
      failed: { on: { retried: 'downloading' } },
      startFailed: { on: { retried: 'opening' } },
      resting: {
        always: { guard: 'isTextToPrepare', target: 'opening' },
        after: { voiceRest: { actions: 'closeVoice' } },
      },
      opening: {
        invoke: { src: 'openVoice' },
        on: {
          voiceOpened: { target: 'speaking', actions: 'recordVoice' },
          voiceFailed: { target: 'startFailed', actions: 'recordVoice' },
        },
      },
      speaking: {
        always: { guard: 'isNothingToPrepare', target: 'resting' },
        invoke: { src: 'prepareText', input: toNextText },
        on: {
          spoken: [
            { guard: 'hasRoom', target: 'saving', actions: 'recordMade' },
            { target: 'speaking', reenter: true, actions: 'recordSize' },
          ],
          speechRefused: { target: 'speaking', reenter: true, actions: 'recordRefusal' },
        },
      },
      saving: {
        invoke: { src: 'saveSpeech', input: toSaveInput },
        on: {
          saved: { target: 'speaking', actions: ['recordSaved', 'removeSurplus'] },
          speechRefused: { target: 'speaking', actions: 'recordRefusal' },
        },
      },
    },
  });
}

function toNextText({ context }: SpeechPreparationPieceInput): string {
  const [text = ''] = listNextTextToPrepare(context);
  return text;
}

function toSaveInput({ context }: SpeechPreparationPieceInput): SaveRequestInput {
  if (context.made === null) {
    throw new Error('There is no speech to save');
  }

  return context.made;
}
