import { type AnnouncementSettings, toAnnouncementSettings } from '@run-my-day/core/announcement';

import type { DeviceDatabase, DeviceTransaction } from './device-data.domain';
import { deviceAnnouncementSettings } from './device-announcement-settings.schema';

export function readAnnouncementSettings(database: DeviceDatabase): AnnouncementSettings {
  const row = database.select().from(deviceAnnouncementSettings).get();
  return toAnnouncementSettings(row?.settings);
}

export function writeAnnouncementSettings(
  transaction: DeviceTransaction,
  settings: AnnouncementSettings
): void {
  transaction.delete(deviceAnnouncementSettings).run();
  transaction.insert(deviceAnnouncementSettings).values({ settings }).run();
}
