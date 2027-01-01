import type { AnnouncementSettings } from '@run-my-day/core/announcement';
import { toItemId } from '@run-my-day/core/sync';

import type {
  AnnouncementSettingsApiInterface,
  DeviceAnnouncementSettingsClientInput,
} from '../../announcement/announcement-settings.domain';
import {
  readAnnouncementSettings,
  writeAnnouncementSettings,
} from '../device-announcement-settings-rows.helpers';
import { queueChange } from './device-outbox.client';

export class DeviceAnnouncementSettingsClient implements AnnouncementSettingsApiInterface {
  private readonly device: DeviceAnnouncementSettingsClientInput;

  constructor(device: DeviceAnnouncementSettingsClientInput) {
    this.device = device;
  }

  async readSettings(): Promise<AnnouncementSettings> {
    const { database } = await this.device.deviceLoader.whenOpen();
    return readAnnouncementSettings(database);
  }

  async saveSettings(request: AnnouncementSettings): Promise<void> {
    const { deviceLoader, ids } = this.device;
    const { database } = await deviceLoader.whenOpen();
    const change = { type: 'saveAnnouncementSettings' as const, request };
    const entry = { id: ids.createId(), change };
    const itemId = toItemId(entry);
    database.transaction(transaction => {
      writeAnnouncementSettings(transaction, request);
      queueChange(transaction, { entry, itemId });
    });
    deviceLoader.queueChange();
  }
}
