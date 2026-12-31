import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

import { defaultSounds } from '@run-my-day/core/announcement';
import { describe, expect, it } from 'vitest';

import { testSentence } from '../../../src/announcement/default-sound.helpers';

describe('the test sentence of the voice', () => {
  it('has its loudest moment at 95% of the highest level, like the speech that the app creates', async () => {
    const path = resolve(import.meta.dirname, `../../../public${testSentence.address}`);
    const file = await readFile(path);

    const samples = file.subarray(file.indexOf('data') + 8);
    const levels = Array.from({ length: samples.length / 2 }, (_, index) =>
      Math.abs(samples.readInt16LE(index * 2))
    );

    expect(Math.max(...levels) / 32_767).toBeCloseTo(0.95, 3);
  });
});

describe('default sounds', () => {
  it.each(defaultSounds)('$label is as long as the app expects', async sound => {
    const path = resolve(import.meta.dirname, `../../../public${sound.address}`);
    const file = await readFile(path);

    const bytesPerSecond = file.readUInt32LE(28);
    const dataStart = file.indexOf('data') + 8;
    const milliseconds = ((file.length - dataStart) / bytesPerSecond) * 1000;

    expect(Math.abs(milliseconds - sound.milliseconds)).toBeLessThan(2);
  });
});
