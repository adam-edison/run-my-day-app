import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

import {
  DEFAULT_SOUND_ADDRESS,
  DEFAULT_SOUND_MILLISECONDS,
} from '../../../src/announcement/default-sound';

describe('default sound', () => {
  it('is as long as the app expects', async () => {
    const path = resolve(import.meta.dirname, `../../../public${DEFAULT_SOUND_ADDRESS}`);
    const file = await readFile(path);

    const bytesPerSecond = file.readUInt32LE(28);
    const dataStart = file.indexOf('data') + 8;
    const milliseconds = ((file.length - dataStart) / bytesPerSecond) * 1000;

    expect(Math.abs(milliseconds - DEFAULT_SOUND_MILLISECONDS)).toBeLessThan(2);
  });
});
