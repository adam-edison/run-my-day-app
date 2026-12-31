import { vi } from 'vitest';

import { VoiceClient } from '../../../src/announcement/api/voice.client.web';
import { SpeechWorkerFake } from '../../_fakes/announcement/speech-worker.fake';

export function openVoice(onProgress = vi.fn()) {
  SpeechWorkerFake.opened = [];
  vi.stubGlobal('Worker', SpeechWorkerFake);
  const voice = new VoiceClient();
  const opening = voice.open(onProgress);
  const [worker] = SpeechWorkerFake.opened;

  if (worker === undefined) {
    throw new Error('The voice started no worker');
  }

  return { voice, opening, worker };
}
