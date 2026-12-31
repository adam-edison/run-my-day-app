import type {
  SpokenAudio,
  VoiceDownload,
  VoiceInterface,
} from '@run-my-day/core/speech-preparation';

import type { PendingAnswer, VoiceAnswer, VoiceRequest } from '../announcement.domain';
import speechFiles from '../speech-files.json';

const { modelFolder, runtimeFolder, voice, files } = speechFiles;
const MODEL_ADDRESS = `/speech/${modelFolder}/resolve/main/onnx/model.onnx`;
const WORKER_ADDRESS = '/speech-worker.js';

export class VoiceClient implements VoiceInterface {
  readonly fullBytes = files.reduce((sum, { bytes }) => sum + bytes, 0);
  private worker: Worker | null = null;
  private pending: PendingAnswer | null = null;
  private lastSpeech: Promise<unknown> = Promise.resolve();

  async isOnDevice(): Promise<boolean> {
    const model = await caches.match(MODEL_ADDRESS);
    return model !== undefined;
  }

  readSavedBytes(): Promise<number> {
    return readCachedBytes(files);
  }

  async open(onProgress: (download: VoiceDownload) => void): Promise<void> {
    if (this.worker !== null) {
      return;
    }

    const worker = new Worker(WORKER_ADDRESS, { type: 'module' });
    this.worker = worker;
    let otherBytes = 0;
    const otherFiles = files.filter(({ path }) => `/speech/${path}` !== MODEL_ADDRESS);
    void readCachedBytes(otherFiles)
      .then(bytes => (otherBytes = bytes))
      .catch(() => undefined);
    const reportAllFiles = ({ loadedBytes }: VoiceDownload) =>
      onProgress({ loadedBytes: otherBytes + loadedBytes, totalBytes: this.fullBytes });

    try {
      const request: VoiceRequest = { type: 'open', modelFolder, runtimeFolder, voice };
      await this.request(worker, request, reportAllFiles);
    } catch (error) {
      if (this.worker === worker) {
        this.close();
      }

      throw error;
    }
  }

  speak(text: string): Promise<SpokenAudio> {
    const { worker } = this;
    const speech = this.lastSpeech.then(() => this.speakNow(worker, text));
    this.lastSpeech = speech.catch(() => undefined);
    return speech;
  }

  close(): void {
    this.worker?.terminate();
    this.worker = null;
    this.pending?.reject(new Error('The voice closed'));
    this.pending = null;
  }

  private async speakNow(worker: Worker | null, text: string): Promise<SpokenAudio> {
    if (worker === null || this.worker !== worker) {
      throw new Error('The voice is closed');
    }

    const answer = await this.request(worker, { type: 'speak', text });

    if (answer.type !== 'spoken') {
      throw new Error('The voice gave no speech');
    }

    return answer;
  }

  private request(
    worker: Worker,
    request: VoiceRequest,
    onProgress: (download: VoiceDownload) => void = () => undefined
  ): Promise<VoiceAnswer> {
    return new Promise((resolve, reject) => {
      this.pending = { reject };
      worker.onerror = () => reject(new Error('The voice could not start'));
      worker.onmessage = ({ data }: MessageEvent<VoiceAnswer>) => {
        if (data.type === 'downloaded') {
          onProgress({ loadedBytes: data.loadedBytes, totalBytes: data.totalBytes });
        } else if (data.type === 'failed') {
          reject(new Error(data.reason));
        } else {
          resolve(data);
        }
      };
      worker.postMessage(request);
    });
  }
}

async function readCachedBytes(listed: typeof files): Promise<number> {
  const reads = listed.map(async ({ path, bytes }) => {
    const file = await caches.match(`/speech/${path}`, { ignoreSearch: true });
    return file === undefined ? 0 : bytes;
  });
  const sizes = await Promise.all(reads);
  return sizes.reduce((sum, bytes) => sum + bytes, 0);
}
