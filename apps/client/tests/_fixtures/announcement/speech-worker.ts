import { vi } from 'vitest';

import { VoiceLibraryFake } from '../../_fakes/announcement/voice-library.fake';

const WORKER_FILE = new URL('../../../public/speech-worker.js', import.meta.url).href;

export async function openSpeechWorker({
  chipMaker,
  failingDevice = '',
}: {
  chipMaker: string | null;
  failingDevice?: string;
}) {
  const answers: unknown[] = [];
  const worker = new EventTarget();
  const voiceLibrary = new VoiceLibraryFake(failingDevice);
  const adapter = chipMaker === null ? null : { info: { vendor: chipMaker } };
  const requestAdapter = vi.fn().mockResolvedValue(adapter);
  vi.doMock('/speech/runtime-test/kokoro.web.js', () => ({ KokoroTTS: voiceLibrary, env: {} }));
  vi.stubGlobal('navigator', { gpu: { requestAdapter } });
  vi.stubGlobal('addEventListener', worker.addEventListener.bind(worker));
  vi.stubGlobal('postMessage', (answer: unknown) => answers.push(answer));
  vi.resetModules();
  await import(WORKER_FILE);
  const data = {
    type: 'open',
    modelFolder: 'kokoro-test',
    runtimeFolder: 'runtime-test',
    voice: 'af_heart',
  };
  worker.dispatchEvent(new MessageEvent('message', { data }));
  return { devices: voiceLibrary.devices, answers };
}
