import { describe, expect, it, vi } from 'vitest';

import { VoiceClient } from '../../../src/announcement/api/voice.client.web';
import { CacheStorageFake } from '../../_fakes/announcement/cache-storage.fake';
import { SpeechWorkerFake } from '../../_fakes/announcement/speech-worker.fake';
import { openVoice } from '../../_fixtures/announcement/voice';

describe('voice in the browser', () => {
  it('reports the download, and then speaks a text', async () => {
    const onProgress = vi.fn();
    const { voice, opening, worker } = openVoice(onProgress);
    worker.answer({ type: 'downloaded', loadedBytes: 130, totalBytes: 326 });
    worker.answer({ type: 'opened' });
    await opening;
    const speaking = voice.speak('Dishes');
    const samples = Float32Array.from([0.5]);
    worker.answer({ type: 'spoken', samples, samplesPerSecond: 24_000 });

    await expect(speaking).resolves.toMatchObject({ samples, samplesPerSecond: 24_000 });
    expect(onProgress).toHaveBeenCalledWith({ loadedBytes: 130, totalBytes: 326 });
    expect(worker.requests.at(-1)).toEqual({ type: 'speak', text: 'Dishes' });
  });

  it('starts a new worker after a failed download', async () => {
    const { voice, opening, worker } = openVoice();
    worker.answer({ type: 'failed', reason: 'No connection' });
    await expect(opening).rejects.toThrow('No connection');

    void voice.open(vi.fn());

    expect(worker.isTerminated).toBe(true);
    expect(SpeechWorkerFake.opened).toHaveLength(2);
  });

  it('ends the request that waits when the voice closes', async () => {
    const { voice, opening, worker } = openVoice();

    voice.close();

    await expect(opening).rejects.toThrow('The voice closed');
    expect(worker.isTerminated).toBe(true);
  });

  it('is on the device once the browser holds the model', async () => {
    const storage = new CacheStorageFake();
    vi.stubGlobal('caches', storage);
    const before = await new VoiceClient().isOnDevice();
    await storage.put('/speech/kokoro-1939ad2/resolve/main/onnx/model.onnx', new Response('model'));

    const after = await new VoiceClient().isOnDevice();

    expect([before, after]).toEqual([false, true]);
  });
});
