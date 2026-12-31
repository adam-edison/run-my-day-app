import { describe, expect, it } from 'vitest';

import { toSpeechFile } from '../../src/speech-preparation/speech-preparation';

describe('speech file', () => {
  it('leaves out the silence around the words, except for 20 milliseconds before and 100 after them', () => {
    const samples = new Float32Array(2000);
    samples.fill(0.5, 330, 1400);

    const file = toSpeechFile({ samples, samplesPerSecond: 1000 });

    expect(file.milliseconds).toBe(1190);
  });

  it('is a WAV file with one channel of 16-bit samples', () => {
    const samples = Float32Array.from([0.5, -0.5, 1, -2]);

    const { bytes } = toSpeechFile({ samples, samplesPerSecond: 24_000 });

    const view = new DataView(bytes);
    const text = new TextDecoder().decode(bytes.slice(0, 16));
    expect(text.replace(/[^A-Za-z ]/g, '')).toBe('RIFFWAVEfmt ');
    expect(view.getUint16(22, true)).toBe(1);
    expect(view.getUint32(24, true)).toBe(24_000);
    expect(view.getUint32(40, true)).toBe(8);
    expect([44, 46, 48, 50].map(offset => view.getInt16(offset, true))).toEqual([
      16_384, -16_383, 32_767, -32_767,
    ]);
  });

  it('is at most 100 milliseconds long when nothing can be heard', () => {
    const file = toSpeechFile({ samples: new Float32Array(1000), samplesPerSecond: 1000 });

    expect(file.milliseconds).toBeLessThanOrEqual(100);
  });
});
