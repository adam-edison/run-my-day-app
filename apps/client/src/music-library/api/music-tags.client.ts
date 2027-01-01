import type { TagsRead } from '@run-my-day/core/music-library-screen';

import type { MusicTagsInterface } from '../music-library.domain';

export class MusicTagsClient implements MusicTagsInterface {
  async readTags(): Promise<TagsRead> {
    return { type: 'notRead' };
  }
}
