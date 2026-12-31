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

  it('reads the length of an M4A file whose details come after its first 300,000 bytes', async () => {
    const song = await readAudioFile('song.m4a');
    const typeBoxLength = new DataView(await song.slice(0, 4).arrayBuffer()).getUint32(0);
    const emptyBox = new Uint8Array(300_000);
    new DataView(emptyBox.buffer).setUint32(0, 300_000);
    emptyBox.set(new TextEncoder().encode('free'), 4);
    const parts = [song.slice(0, typeBoxLength), emptyBox, song.slice(typeBoxLength)];

    const read = await new MusicTagsClient().readTags(new File(parts, 'long.m4a'));

    expect(read).toMatchObject({
      type: 'read',
      tags: { lengthInSeconds: expect.closeTo(40, 0) },
    });
  });

  it('answers that a file was not read when its bytes cannot be read', async () => {
    const file = await readAudioFile('tagged.mp3');
    const failure = new DOMException('The file could not be read', 'NotReadableError');
    vi.spyOn(file, 'slice').mockReturnValue(
      Object.assign(new Blob(), { arrayBuffer: () => Promise.reject(failure) })
    );

    expect(await new MusicTagsClient().readTags(file)).toEqual({ type: 'notRead' });
  });

  it('reads the length at the end of an Ogg file of more than 300,000 bytes', async () => {
    const song = await readAudioFile('song.ogg');
    const bytes = Buffer.from(await song.arrayBuffer());
    const middlePage = bytes.indexOf('OggS', bytes.length / 2);
    const nextPage = bytes.indexOf('OggS', middlePage + 4);
    const page = bytes.subarray(middlePage, nextPage);
    const pages = Array.from({ length: Math.ceil(300_000 / page.length) }, () => page);
    const parts = [bytes.subarray(0, middlePage), ...pages, bytes.subarray(middlePage)];

    const read = await new MusicTagsClient().readTags(new File(parts, 'long.ogg'));

    expect(read).toMatchObject({
      type: 'read',
      tags: { lengthInSeconds: expect.closeTo(40, 0) },
    });
  });
});
