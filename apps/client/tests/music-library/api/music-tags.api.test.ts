import { describe, expect, it, vi } from 'vitest';

import { MusicTagsClient } from '../../../src/music-library/api/music-tags.client.web';
import { readAudioFile } from '../../_fixtures/music-library/audio-file';

describe('music file tags', () => {
  it('reads every tag of an MP3', async () => {
    const file = await readAudioFile('tagged.mp3');

    const read = await new MusicTagsClient().readTags(file);

    expect(read).toMatchObject({
      type: 'read',
      tags: {
        title: 'Thunderstruck',
        artist: 'AC/DC',
        album: 'TheRazorsEdge',
        genres: ['Rock'],
        year: 1990,
        bpm: 134,
        key: 'Bm',
        language: 'eng',
      },
    });
  });

  it.each(['album-tags.mp3', 'album-tags.flac'])(
    'reads the album artist, disc 2 of 2, and track 3 of 12 of %s',
    async name => {
      const file = await readAudioFile(name);

      const read = await new MusicTagsClient().readTags(file);

      expect(read).toMatchObject({
        type: 'read',
        tags: { albumArtist: 'AC/DC', discNumber: 2, trackNumber: 3 },
      });
    }
  );

  it('reads the two genres "Rock" and "Folk, World, & Country" of a FLAC file apart', async () => {
    const file = await readAudioFile('two-genres.flac');

    const read = await new MusicTagsClient().readTags(file);

    expect(read).toMatchObject({
      type: 'read',
      tags: { genres: ['Rock', 'Folk, World, & Country'] },
    });
  });

  it.each([
    ['tagged.mp3', 40],
    ['song.m4a', 40],
    ['song.flac', 40],
    ['song.ogg', 40],
    ['song.oga', 40],
    ['song.opus', 40],
    ['song.webm', 40],
    ['song.wav', 5],
  ])('reads the length of %s as %i seconds', async (name, seconds) => {
    const file = await readAudioFile(name);

    const read = await new MusicTagsClient().readTags(file);

    expect(read).toMatchObject({
      type: 'read',
      tags: { lengthInSeconds: expect.closeTo(seconds, 0) },
    });
  });

  it('finds no length in an MP3 with a changing bit rate and no stored length', async () => {
    const file = await readAudioFile('no-length.mp3');

    const read = await new MusicTagsClient().readTags(file);

    expect(read).toMatchObject({ type: 'read', tags: { lengthInSeconds: undefined } });
  });

  it('reads the length of the same MP3 after its length tag is set to 40 seconds', async () => {
    const file = await readAudioFile('length-tag.mp3');

    const read = await new MusicTagsClient().readTags(file);

    expect(read).toMatchObject({ type: 'read', tags: { lengthInSeconds: 40 } });
  });

  it('answers unreadable for an M4A file that is not music', async () => {
    const file = new File(['not music'], 'broken.m4a');

    expect(await new MusicTagsClient().readTags(file)).toEqual({ type: 'unreadable' });
  });

  it('reads the tags of an MP3 file of 5 MB with 2 reads, one of its start and one of its end', async () => {
    const tagged = await readAudioFile('tagged.mp3');
    const file = new File([tagged, new Uint8Array(5_000_000)], 'long.mp3');
    const readFile = vi.spyOn(file, 'slice');

    const read = await new MusicTagsClient().readTags(file);

    expect(read).toMatchObject({ type: 'read', tags: { title: 'Thunderstruck' } });
    expect(readFile).toHaveBeenCalledTimes(2);
  });
});
