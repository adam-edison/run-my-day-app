import { afterEach, describe, expect, it, vi } from 'vitest';

import { openSpeechWorker } from '../_fixtures/announcement/speech-worker';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('speech worker', () => {
  it('makes speech on the processor, also when the device has a graphics chip', async () => {
    const requestAdapter = vi.fn().mockResolvedValue({});
    vi.stubGlobal('navigator', { gpu: { requestAdapter } });
    const { loadVoice, answers } = await openSpeechWorker();

    await vi.waitFor(() => expect(answers).toEqual([{ type: 'opened' }]));

    expect(loadVoice).toHaveBeenCalledOnce();
    expect(loadVoice).toHaveBeenCalledWith(
      'kokoro-test',
      expect.objectContaining({ device: 'wasm', dtype: 'fp32' })
    );
  });
});
