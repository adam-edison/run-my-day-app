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
    const samples = Float32Array.from([0.475, -0.475, 0.95, -0.95]);

    const { bytes } = toSpeechFile({ samples, samplesPerSecond: 24_000 });

    const view = new DataView(bytes);
    const text = new TextDecoder().decode(bytes.slice(0, 16));
    expect(text.replace(/[^A-Za-z ]/g, '')).toBe('RIFFWAVEfmt ');
    expect(view.getUint16(22, true)).toBe(1);
    expect(view.getUint32(24, true)).toBe(24_000);
    expect(view.getUint32(40, true)).toBe(8);
    expect([44, 46, 48, 50].map(offset => view.getInt16(offset, true))).toEqual([
      15_564, -15_564, 31_129, -31_129,
    ]);
  });

  it.each([
    {
      sentence: 'a quiet sentence',
      samples: [0.225, -0.45, 0.1],
      expected: [0.475, -0.95, 0.2111],
    },
    {
      sentence: 'a sentence that is too loud',
      samples: [1.2, -0.6, 0.3],
      expected: [0.95, -0.475, 0.2375],
    },
  ])('raises or lowers $sentence until its loudest moment is at 95%', ({ samples, expected }) => {
    const { bytes } = toSpeechFile({
      samples: Float32Array.from(samples),
      samplesPerSecond: 24_000,
    });

    const view = new DataView(bytes);
    const levels = [44, 46, 48].map(offset => view.getInt16(offset, true) / 32_767);
    levels.forEach((level, index) => expect(level).toBeCloseTo(expected[index]!, 3));
  });

  it('keeps a sentence silent when nothing can be heard', () => {
    const samples = new Float32Array(1000).fill(0.005);

    const { bytes } = toSpeechFile({ samples, samplesPerSecond: 1000 });

    const view = new DataView(bytes);
    const levels = Array.from({ length: (bytes.byteLength - 44) / 2 }, (_, index) =>
      Math.abs(view.getInt16(44 + index * 2, true) / 32_767)
    );
    expect(Math.max(0, ...levels)).toBeLessThan(0.01);
  });

  it('is at most 100 milliseconds long when nothing can be heard', () => {
    const file = toSpeechFile({ samples: new Float32Array(1000), samplesPerSecond: 1000 });

    expect(file.milliseconds).toBeLessThanOrEqual(100);
  });
});
