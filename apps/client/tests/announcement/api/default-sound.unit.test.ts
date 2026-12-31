import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

import { defaultSounds } from '@run-my-day/core/announcement';
import { describe, expect, it } from 'vitest';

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
