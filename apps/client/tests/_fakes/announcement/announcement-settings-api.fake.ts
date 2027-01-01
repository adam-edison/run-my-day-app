import type { AnnouncementSettings } from '@run-my-day/core/announcement';

import type { AnnouncementSettingsApiInterface } from '../../../src/announcement/announcement-settings.domain';

export class AnnouncementSettingsApiFake implements AnnouncementSettingsApiInterface {
  private readonly settings: AnnouncementSettings;

  constructor(settings: AnnouncementSettings = { announcesFreeTime: true }) {
    this.settings = settings;
  }

  async readSettings(): Promise<AnnouncementSettings> {
    return this.settings;
  }

  async saveSettings(): Promise<void> {
    return undefined;
  }
}
