import type { ReadFileTags } from '@run-my-day/core/music-library';
import { parseBlob } from 'music-metadata';

import type { MusicTagsInterface } from '../music-library.domain';

export class MusicTagsClient implements MusicTagsInterface {
  async readTags(file: Blob): Promise<ReadFileTags> {
    const { common, format } = await parseBlob(file, { skipCovers: true });
    return {
      title: common.title,
      artist: common.artist,
      album: common.album,
      genres: common.genres,
      year: common.year,
      bpm: common.bpm,
      key: common.key,
      language: common.language,
      mood: common.mood,
      lengthInSeconds: format.duration,
    };
  }
}
