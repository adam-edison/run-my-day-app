import {
  type DefaultSoundSettings,
  type SaveDefaultSoundRequest,
  toDefaultSoundSettings,
} from '@run-my-day/core/announcement';
import { eq } from 'drizzle-orm';

import type { DatabaseTransaction } from '../database/database.domain';
import type {
  DefaultSoundRepositoryInput,
  DefaultSoundRepositoryInterface,
} from './default-sound.domain';
import { defaultSound } from './default-sound.schema';

export class DefaultSoundRepository implements DefaultSoundRepositoryInterface {
  private readonly transaction: DatabaseTransaction;

  constructor({ databaseTransaction }: DefaultSoundRepositoryInput) {
    this.transaction = databaseTransaction;
  }

  async findDefaultSound(userId: string): Promise<DefaultSoundSettings> {
    const ownedByUser = eq(defaultSound.userId, userId);
    const [row] = await this.transaction
      .select({ sound: defaultSound.sound, volume: defaultSound.volume })
      .from(defaultSound)
      .where(ownedByUser);
    return toDefaultSoundSettings(row);
  }

  async saveDefaultSound(request: SaveDefaultSoundRequest, userId: string): Promise<void> {
    await this.transaction
      .insert(defaultSound)
      .values({ ...request, userId })
      .onConflictDoUpdate({ target: defaultSound.userId, set: request });
  }
}
