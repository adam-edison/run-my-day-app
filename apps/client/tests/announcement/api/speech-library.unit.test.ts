import { describe, expect, it, vi } from 'vitest';

import { SpeechLibraryClient } from '../../../src/announcement/api/speech-library.client.web';
import { CacheStorageFake } from '../../_fakes/announcement/cache-storage.fake';

describe('speech library in the browser', () => {
  it('keeps the speech, its length, and its size after the app opens again', async () => {
    vi.stubGlobal('caches', new CacheStorageFake());
    const bytes = new TextEncoder().encode('speech').buffer;
    await new SpeechLibraryClient().save('Dishes & pans, 10 minutes?', {
      bytes,
      milliseconds: 1250,
    });

    const reopened = new SpeechLibraryClient();

    const saved = await reopened.readSavedSpeech();
    const speech = await reopened.read('Dishes & pans, 10 minutes?');
    expect([...saved]).toEqual([
      ['Dishes & pans, 10 minutes?', { milliseconds: 1250, byteCount: 6 }],
    ]);
    expect(new TextDecoder().decode(speech ?? undefined)).toBe('speech');
  });

  it('measures speech that was saved without its size', async () => {
    const storage = new CacheStorageFake();
    vi.stubGlobal('caches', storage);
    const headers = { 'X-Speech-Milliseconds': '900' };
    await storage.put(
      '/announcements/kokoro-1939ad2/af_heart?text=Dishes',
      new Response('older speech', { headers })
    );

    const saved = await new SpeechLibraryClient().readSavedSpeech();

    expect([...saved]).toEqual([['Dishes', { milliseconds: 900, byteCount: 12 }]]);
  });

  it('gives no speech for a text that it removed', async () => {
    vi.stubGlobal('caches', new CacheStorageFake());
    const library = new SpeechLibraryClient();
    await library.save('Dishes', { bytes: new ArrayBuffer(2), milliseconds: 100 });

    await library.remove(['Dishes']);

    await expect(library.read('Dishes')).resolves.toBeNull();
    await expect(library.readSavedSpeech()).resolves.toEqual(new Map());
  });

  it('deletes the speech of an earlier voice', async () => {
    const storage = new CacheStorageFake();
    await storage.put('/announcements/earlier/voice?text=Dishes', new Response('speech'));
    vi.stubGlobal('caches', storage);

    const saved = await new SpeechLibraryClient().readSavedSpeech();

    expect(saved.size).toBe(0);
    expect(storage.files.size).toBe(0);
  });
});
