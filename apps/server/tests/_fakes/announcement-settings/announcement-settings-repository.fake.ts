import type {
  AnnouncementSettings,
  SaveAnnouncementSettingsRequest,
} from '@run-my-day/core/announcement';

import type { AnnouncementSettingsRepositoryInterface } from '../../../src/announcement-settings/announcement-settings.domain';

export class AnnouncementSettingsRepositoryFake implements AnnouncementSettingsRepositoryInterface {
  private readonly savedByUser = new Map<string, AnnouncementSettings>();

  async findAnnouncementSettings(userId: string): Promise<AnnouncementSettings> {
    return this.savedByUser.get(userId) ?? { announcesFreeTime: true };
  }

  async saveAnnouncementSettings(
    request: SaveAnnouncementSettingsRequest,
    userId: string
  ): Promise<void> {
    const before = await this.findAnnouncementSettings(userId);
    this.savedByUser.set(userId, { ...before, ...request });
  }
}
