import { describe, expect, it } from 'vitest';

import { toOwnSoundFile } from '../../src/announcement/announcement';
import { readSamples } from '../_fixtures/announcement/wave-samples';

const loudest = 32_767;

describe('a sound file of your own', () => {
  it('plays only the first 6 seconds of a file of 60 seconds', () => {
    const channel = new Float32Array(60_000).fill(1);

    const file = toOwnSoundFile({ channels: [channel], samplesPerSecond: 1000 });

    expect(file.milliseconds).toBe(6000);
  });

  it('fades out from second 5 to second 6 of a file of 60 seconds', () => {
    const channel = new Float32Array(60_000).fill(1);

    const { bytes } = toOwnSoundFile({ channels: [channel], samplesPerSecond: 1000 });

    const samples = readSamples(bytes);
    const levels = [0, 4999, 5500, 5750, 5999].map(index => (samples[index] ?? 0) / loudest);
    expect(levels.map(level => Number(level.toFixed(2)))).toEqual([1, 1, 0.5, 0.25, 0]);
  });

  it.each([1000, 6000])('plays a file of %i milliseconds to its end, without a fade', length => {
    const channel = new Float32Array(length).fill(1);

    const { bytes, milliseconds } = toOwnSoundFile({ channels: [channel], samplesPerSecond: 1000 });

    expect(milliseconds).toBe(length);
    expect(readSamples(bytes).at(-1)).toBe(loudest);
  });

  it('keeps the silence at the start and the end of the file', () => {
    const channel = new Float32Array(3000).fill(1, 1000, 2000);

    const file = toOwnSoundFile({ channels: [channel], samplesPerSecond: 1000 });

    expect(file.milliseconds).toBe(3000);
  });

  it('mixes the left and the right side into one', () => {
    const left = new Float32Array([1, 1, 0]);
    const right = new Float32Array([0, 1, 0]);

    const { bytes } = toOwnSoundFile({ channels: [left, right], samplesPerSecond: 1000 });

    expect([...readSamples(bytes)]).toEqual([16_384, 32_767, 0]);
  });
});
