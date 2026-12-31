import { onTestFinished, vi } from 'vitest';

const samplesPerSecond = 1000;

export function chooseFile(file: File | null): number[] {
  const readSizes: number[] = [];
  const input = Object.assign(new EventTarget(), {
    files: file === null ? [] : [file],
    click: () => input.dispatchEvent(new Event(file === null ? 'cancel' : 'change')),
  });
  vi.stubGlobal('document', { createElement: () => input });
  vi.stubGlobal(
    'OfflineAudioContext',
    class {
      async decodeAudioData(bytes: ArrayBuffer) {
        readSizes.push(bytes.byteLength);
        const seconds = Number(new TextDecoder().decode(bytes));

        if (Number.isNaN(seconds)) {
          throw new Error('Unable to decode audio data');
        }

        const samples = new Float32Array(seconds * samplesPerSecond).fill(0.5);
        return {
          length: samples.length,
          duration: seconds,
          numberOfChannels: 1,
          sampleRate: samplesPerSecond,
          getChannelData: () => samples,
        };
      }
    }
  );
  onTestFinished(() => {
    vi.unstubAllGlobals();
  });
  return readSizes;
}
