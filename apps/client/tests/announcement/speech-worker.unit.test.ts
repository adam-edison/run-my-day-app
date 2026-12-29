import { afterEach, describe, expect, it, vi } from 'vitest';

import { openSpeechWorker } from '../_fixtures/announcement/speech-worker';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('speech worker', () => {
  it('makes speech on the processor of a phone with a Qualcomm graphics chip', async () => {
    const { devices, answers } = await openSpeechWorker({ chipMaker: 'qualcomm' });

    await vi.waitFor(() => expect(answers).toEqual([{ type: 'opened' }]));

    expect(devices).toEqual(['wasm']);
  });

  it('makes speech on the processor of a device without a graphics chip', async () => {
    const { devices, answers } = await openSpeechWorker({ chipMaker: null });

    await vi.waitFor(() => expect(answers).toEqual([{ type: 'opened' }]));

    expect(devices).toEqual(['wasm']);
  });

  it('makes speech on the graphics chip of an Apple device', async () => {
    const { devices, answers } = await openSpeechWorker({ chipMaker: 'apple' });

    await vi.waitFor(() => expect(answers).toEqual([{ type: 'opened' }]));

    expect(devices).toEqual(['webgpu']);
  });

  it('turns to the processor when the graphics chip of an Apple device fails', async () => {
    const { devices, answers } = await openSpeechWorker({
      chipMaker: 'apple',
      failingDevice: 'webgpu',
    });

    await vi.waitFor(() => expect(answers).toEqual([{ type: 'opened' }]));

    expect(devices).toEqual(['webgpu', 'wasm']);
  });
});
