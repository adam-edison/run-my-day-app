import { fromCallback } from 'xstate';

import { toSpeechFile } from './speech-file.helpers';
import type { SpeechPorts, SpeechRequestEvent } from './speech-preparation.domain';

export function createCheckRequest({ voice, speechStore }: SpeechPorts) {
  return fromCallback<SpeechRequestEvent>(({ sendBack }) => {
    const lengthsRead = speechStore.readLengths().catch(() => new Map<string, number>());
    const voiceCheck = voice.isOnDevice().catch(() => false);
    void Promise.all([lengthsRead, voiceCheck]).then(([lengths, isVoiceOnDevice]) =>
      sendBack({ type: 'checked', lengths, isVoiceOnDevice })
    );
  });
}

export function createVoiceRequest({ voice }: SpeechPorts) {
  return fromCallback<SpeechRequestEvent>(({ sendBack }) => {
    const answer = voice
      .open(download => sendBack({ type: 'downloaded', download }))
      .then(
        (): SpeechRequestEvent => ({ type: 'voiceOpened' }),
        (): SpeechRequestEvent => ({ type: 'voiceFailed' })
      );
    void answer.then(sendBack);
  });
}

export function createSpeechRequest(ports: SpeechPorts) {
  return fromCallback<SpeechRequestEvent, string>(({ input, sendBack }) => {
    const answer = prepareSpeech(ports, input).catch((): SpeechRequestEvent => ({
      type: 'speechRefused',
      text: input,
    }));
    void answer.then(sendBack);
  });
}

async function prepareSpeech(
  { voice, speechStore }: SpeechPorts,
  text: string
): Promise<SpeechRequestEvent> {
  const audio = await voice.speak(text);
  const file = toSpeechFile(audio);
  await speechStore.save(text, file);
  return { type: 'spoken', text, milliseconds: file.milliseconds };
}
