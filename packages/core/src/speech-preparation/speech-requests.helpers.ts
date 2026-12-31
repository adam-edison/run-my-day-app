import { fromCallback } from 'xstate';

import { toSpeechFile } from './speech-file.helpers';
import type {
  SavedSpeech,
  SaveRequestInput,
  SpeechPorts,
  SpeechRequestEvent,
} from './speech-preparation.domain';

export function createCheckRequest({ voice, speechStore }: SpeechPorts) {
  return fromCallback<SpeechRequestEvent>(({ sendBack }) => {
    const savedRead = speechStore.readSavedSpeech().catch(() => new Map<string, SavedSpeech>());
    const voiceCheck = voice.isOnDevice().catch(() => false);
    void Promise.all([savedRead, voiceCheck, readVoiceBytes(voice)]).then(
      ([saved, isVoiceOnDevice, voiceBytes]) =>
        sendBack({ type: 'checked', saved, isVoiceOnDevice, voiceBytes })
    );
  });
}

export function createVoiceRequest({ voice }: SpeechPorts) {
  return fromCallback<SpeechRequestEvent>(({ sendBack }) => {
    const answer = voice
      .open(download => sendBack({ type: 'downloaded', download }))
      .then(() => readVoiceBytes(voice))
      .then(
        (voiceBytes): SpeechRequestEvent => ({ type: 'voiceOpened', voiceBytes }),
        (): SpeechRequestEvent => ({ type: 'voiceFailed' })
      );
    void answer.then(sendBack);
  });
}

export function createSpeechRequest({ voice }: SpeechPorts) {
  return fromCallback<SpeechRequestEvent, string>(({ input: text, sendBack }) => {
    const answer = voice
      .speak(text)
      .then((audio): SpeechRequestEvent => ({ type: 'spoken', text, file: toSpeechFile(audio) }))
      .catch((): SpeechRequestEvent => ({ type: 'speechRefused', text }));
    void answer.then(sendBack);
  });
}

export function createSaveRequest({ speechStore }: SpeechPorts) {
  return fromCallback<SpeechRequestEvent, SaveRequestInput>(({ input, sendBack }) => {
    const { text, file, textsToRemove } = input;
    const answer = speechStore
      .remove(textsToRemove)
      .then(() => speechStore.save(text, file))
      .then(
        (): SpeechRequestEvent => ({ type: 'saved' }),
        (): SpeechRequestEvent => ({ type: 'speechRefused', text })
      );
    void answer.then(sendBack);
  });
}

function readVoiceBytes(voice: SpeechPorts['voice']): Promise<number> {
  return voice.readSavedBytes().catch(() => 0);
}
