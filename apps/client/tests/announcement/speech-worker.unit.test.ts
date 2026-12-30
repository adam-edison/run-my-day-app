import { afterEach, describe, expect, it, vi } from 'vitest';

import { openSpeechWorker } from '../_fixtures/announcement/speech-worker';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('speech worker', () => {
  it('makes speech on the processor of a device that has a graphics chip', async () => {
    const { devices, answers } = await openSpeechWorker();

    await vi.waitFor(() => expect(answers).toEqual([{ type: 'opened' }]));

    expect(devices).toEqual(['wasm']);
  });
});
