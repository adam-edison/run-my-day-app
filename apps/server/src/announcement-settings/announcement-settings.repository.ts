import {
  type AnnouncementSettings,
  type SaveAnnouncementSettingsRequest,
  toAnnouncementSettings,
} from '@run-my-day/core/announcement';
import { eq } from 'drizzle-orm';

import type { DatabaseTransaction } from '../database/database.domain';
import type {
  AnnouncementSettingsRepositoryInput,
  AnnouncementSettingsRepositoryInterface,
} from './announcement-settings.domain';
import { announcementSettings } from './announcement-settings.schema';

export class AnnouncementSettingsRepository implements AnnouncementSettingsRepositoryInterface {
  private readonly transaction: DatabaseTransaction;

  constructor({ databaseTransaction }: AnnouncementSettingsRepositoryInput) {
    this.transaction = databaseTransaction;
  }

  async findAnnouncementSettings(userId: string): Promise<AnnouncementSettings> {
    const ownedByUser = eq(announcementSettings.userId, userId);
    const [row] = await this.transaction
      .select({ announcesFreeTime: announcementSettings.announcesFreeTime })
      .from(announcementSettings)
      .where(ownedByUser);
    return toAnnouncementSettings(row);
  }

  async saveAnnouncementSettings(
    request: SaveAnnouncementSettingsRequest,
    userId: string
  ): Promise<void> {
    await this.transaction
      .insert(announcementSettings)
      .values({ ...request, userId })
      .onConflictDoUpdate({ target: announcementSettings.userId, set: request });
  }
}
