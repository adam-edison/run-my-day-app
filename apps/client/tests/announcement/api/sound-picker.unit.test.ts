import { describe, expect, it } from 'vitest';

import { SoundPickerClient } from '../../../src/announcement/api/sound-picker.client';
import type { MusicTagsInterface } from '../../../src/music-library/music-library.domain';
import { MusicTagsClient } from '../../../src/music-library/api/music-tags.client';
import { chooseFile } from '../../_fixtures/announcement/chosen-file';

describe('the sound file that you choose', () => {
  it('becomes a sound with the name of the file', async () => {
    chooseFile(new File(['2'], 'Doorbell.mp3'));

    const picked = await new SoundPickerClient({ musicTags: new MusicTagsClient() }).pickSound();

    expect(picked).toMatchObject({
      type: 'sound',
      sound: { name: 'Doorbell.mp3', milliseconds: 2000 },
    });
  });

  it('brings the title that is inside the file', async () => {
    chooseFile(new File(['2'], 'track-07.mp3'));
    const musicTags: MusicTagsInterface = {
      readTags: async () => ({ type: 'read', tags: { title: 'Coach whistle' } }),
    };

    const picked = await new SoundPickerClient({ musicTags }).pickSound();

    expect(picked).toMatchObject({
      type: 'sound',
      sound: { name: 'track-07.mp3', title: 'Coach whistle' },
    });
  });

  it('has no title when the file has none', async () => {
    chooseFile(new File(['2'], 'Doorbell.mp3'));
    const musicTags: MusicTagsInterface = { readTags: async () => ({ type: 'read', tags: {} }) };

    const picked = await new SoundPickerClient({ musicTags }).pickSound();

    expect(picked).toMatchObject({ sound: { name: 'Doorbell.mp3', title: undefined } });
  });

  it('is not a sound when the browser cannot read it', async () => {
    chooseFile(new File(['shopping list'], 'List.txt'));

    expect(await new SoundPickerClient({ musicTags: new MusicTagsClient() }).pickSound()).toEqual({
      type: 'notASound',
    });
  });

  it('is not a sound when nothing is in it', async () => {
    chooseFile(new File(['0'], 'Empty.wav'));

    expect(await new SoundPickerClient({ musicTags: new MusicTagsClient() }).pickSound()).toEqual({
      type: 'notASound',
    });
  });

  it('is nothing when you close the list of files', async () => {
    chooseFile(null);

    expect(
      await new SoundPickerClient({ musicTags: new MusicTagsClient() }).pickSound()
    ).toBeNull();
  });

  it('reads only the first megabyte of a long file', async () => {
    const readSizes = chooseFile(new File(['60', ' '.repeat(9_000_000)], 'Song.mp3'));

    const picked = await new SoundPickerClient({ musicTags: new MusicTagsClient() }).pickSound();

    expect(picked).toMatchObject({ sound: { milliseconds: 6000 } });
    expect(readSizes).toEqual([1_000_000]);
  });

  it('reads the first 5 megabytes and then the whole file when the parts are too short', async () => {
    const readSizes = chooseFile(new File(['3', ' '.repeat(5_999_999)], 'Picture first.mp3'));

    const picked = await new SoundPickerClient({ musicTags: new MusicTagsClient() }).pickSound();

    expect(picked).toMatchObject({ sound: { milliseconds: 3000 } });
    expect(readSizes).toEqual([1_000_000, 5_000_000, 6_000_000]);
  });
});
