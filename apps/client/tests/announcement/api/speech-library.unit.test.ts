import { describe, expect, it, vi } from 'vitest';

import { SpeechLibraryClient } from '../../../src/announcement/api/speech-library.client.web';
import speechFiles from '../../../src/announcement/speech-files.json';
import { CacheStorageFake } from '../../_fakes/announcement/cache-storage.fake';

describe('speech library in the browser', () => {
  it('keeps the speech and its length after the app opens again', async () => {
    vi.stubGlobal('caches', new CacheStorageFake());
    const bytes = new TextEncoder().encode('speech').buffer;
    await new SpeechLibraryClient().save('Dishes & pans, 10 minutes?', {
      bytes,
      milliseconds: 1250,
    });

    const reopened = new SpeechLibraryClient();

    const lengths = await reopened.readLengths();
    const speech = await reopened.read('Dishes & pans, 10 minutes?');
    expect([...lengths]).toEqual([['Dishes & pans, 10 minutes?', 1250]]);
    expect(new TextDecoder().decode(speech ?? undefined)).toBe('speech');
  });

  it('gives no speech for a text that it removed', async () => {
    vi.stubGlobal('caches', new CacheStorageFake());
    const library = new SpeechLibraryClient();
    await library.save('Dishes', { bytes: new ArrayBuffer(2), milliseconds: 100 });

    await library.remove(['Dishes']);

    await expect(library.read('Dishes')).resolves.toBeNull();
    await expect(library.readLengths()).resolves.toEqual(new Map());
  });

  it('deletes the quiet speech from before the voice got louder', async () => {
    const storage = new CacheStorageFake();
    const folder = `/announcements/${speechFiles.modelFolder}/${speechFiles.voice}`;
    await storage.put(`${folder}?text=Dishes`, new Response('quiet speech'));
    vi.stubGlobal('caches', storage);
    const library = new SpeechLibraryClient();

    const lengths = await library.readLengths();
    await library.save('Dishes', { bytes: new ArrayBuffer(2), milliseconds: 100 });

    expect(lengths.size).toBe(0);
    expect(storage.files.size).toBe(1);
    await expect(library.readLengths()).resolves.toEqual(new Map([['Dishes', 100]]));
  });

  it('deletes the speech of an earlier voice', async () => {
    const storage = new CacheStorageFake();
    await storage.put('/announcements/earlier/voice?text=Dishes', new Response('speech'));
    vi.stubGlobal('caches', storage);

    const lengths = await new SpeechLibraryClient().readLengths();

    expect(lengths.size).toBe(0);
    expect(storage.files.size).toBe(0);
  });
});
