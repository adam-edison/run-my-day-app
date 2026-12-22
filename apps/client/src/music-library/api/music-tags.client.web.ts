import type { TagsRead } from '@run-my-day/core/music-library-screen';
import { parseBlob } from 'music-metadata';

import type { MusicTagsInterface } from '../music-library.domain';

export class MusicTagsClient implements MusicTagsInterface {
  async readTags(file: Blob): Promise<TagsRead> {
    try {
      const { common, format } = await parseBlob(file, { skipCovers: true });
      const tags = {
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
      return { type: 'read', tags };
    } catch {
      return { type: 'unreadable' };
    }
  }
}
