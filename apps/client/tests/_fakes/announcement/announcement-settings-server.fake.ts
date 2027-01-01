import type {
  AnnouncementSettings,
  SaveAnnouncementSettingsRequest,
} from '@run-my-day/core/announcement';

import type {
  AnnouncementSettingsServerInterface,
  SaveAnnouncementSettingsResult,
} from '../../../src/announcement/announcement-settings.domain';

export class AnnouncementSettingsServerFake implements AnnouncementSettingsServerInterface {
  settings: AnnouncementSettings = { announcesFreeTime: true };

  async saveAnnouncementSettings({
    announcesFreeTime,
  }: SaveAnnouncementSettingsRequest): Promise<SaveAnnouncementSettingsResult> {
    this.settings = { announcesFreeTime };
    return { type: 'saved' };
  }

  async readAnnouncementSettings(): Promise<AnnouncementSettings> {
    return this.settings;
  }
}
