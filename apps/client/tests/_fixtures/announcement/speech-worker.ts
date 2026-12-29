import { vi } from 'vitest';

const WORKER_FILE = new URL('../../../public/speech-worker.js', import.meta.url).href;

export async function openSpeechWorker() {
  const answers: unknown[] = [];
  const generate = vi.fn().mockResolvedValue({ audio: new Float32Array(1), sampling_rate: 24_000 });
  const loadVoice = vi.fn().mockResolvedValue({ generate });
  const worker = new EventTarget();
  vi.doMock('/speech/runtime-test/kokoro.web.js', () => ({
    KokoroTTS: { from_pretrained: loadVoice },
    env: {},
  }));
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
  return { loadVoice, answers };
}
