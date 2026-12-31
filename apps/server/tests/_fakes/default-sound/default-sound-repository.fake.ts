import type { DefaultSoundSettings, SaveDefaultSoundRequest } from '@run-my-day/core/announcement';

import type { DefaultSoundRepositoryInterface } from '../../../src/default-sound/default-sound.domain';

export class DefaultSoundRepositoryFake implements DefaultSoundRepositoryInterface {
  private readonly savedByUser = new Map<string, DefaultSoundSettings>();

  async findDefaultSound(userId: string): Promise<DefaultSoundSettings> {
    return this.savedByUser.get(userId) ?? { sound: 'correct', volume: 100 };
  }

  async saveDefaultSound(request: SaveDefaultSoundRequest, userId: string): Promise<void> {
    const before = await this.findDefaultSound(userId);
    this.savedByUser.set(userId, { ...before, ...request });
  }
}
