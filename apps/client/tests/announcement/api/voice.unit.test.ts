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
    await vi.waitFor(() => expect(worker.requests).toHaveLength(2));
    worker.answer({ type: 'spoken', samples, samplesPerSecond: 24_000 });

    await expect(speaking).resolves.toMatchObject({ samples, samplesPerSecond: 24_000 });
    expect(onProgress).toHaveBeenCalledWith({ loadedBytes: 130, totalBytes: 349_833_732 });
    expect(worker.requests.at(-1)).toEqual({ type: 'speak', text: 'Dishes' });
  });

  it('counts each file once in the download, also when the browser holds the largest file', async () => {
    const storage = new CacheStorageFake();
    await storage.put('/speech/kokoro-1939ad2/resolve/main/onnx/model.onnx', new Response('model'));
    await storage.put('/speech/kokoro-1939ad2/voices/af_heart.bin', new Response('voice'));
    vi.stubGlobal('caches', storage);
    const onProgress = vi.fn();
    const { worker } = openVoice(onProgress);

    await vi.waitFor(() => {
      worker.answer({ type: 'downloaded', loadedBytes: 1000, totalBytes: 325_532_232 });
      expect(onProgress).toHaveBeenLastCalledWith({
        loadedBytes: 523_240,
        totalBytes: 349_833_732,
      });
    });
  });

  it('knows how much space its saved files take, also of a file saved with a revision', async () => {
    const storage = new CacheStorageFake();
    vi.stubGlobal('caches', storage);
    const before = await new VoiceClient().readSavedBytes();
    await storage.put('/speech/kokoro-1939ad2/voices/af_heart.bin', new Response('voice'));
    await storage.put(
      '/speech/kokoro-js-1.2.1/kokoro.web.js?__WB_REVISION__=1',
      new Response('js')
    );

    const after = await new VoiceClient().readSavedBytes();

    expect([before, after]).toEqual([0, 522_240 + 2_135_103]);
  });

  it('gives each text its own speech when a second text is asked for during the first', async () => {
    const { voice, opening, worker } = openVoice();
    worker.answer({ type: 'opened' });
    await opening;
    const dishes = voice.speak('Dishes');
    const shower = voice.speak('Shower');
    const samples = [Float32Array.from([0.25]), Float32Array.from([0.75])] as const;

    await vi.waitFor(() => expect(worker.requests.at(-1)).toMatchObject({ text: 'Dishes' }));
    worker.answer({ type: 'spoken', samples: samples[0], samplesPerSecond: 24_000 });
    await vi.waitFor(() => expect(worker.requests.at(-1)).toMatchObject({ text: 'Shower' }));
    worker.answer({ type: 'spoken', samples: samples[1], samplesPerSecond: 24_000 });

    await expect(dishes).resolves.toMatchObject({ samples: samples[0] });
    await expect(shower).resolves.toMatchObject({ samples: samples[1] });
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
