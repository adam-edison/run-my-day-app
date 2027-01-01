import type { AnnouncementSettings } from '@run-my-day/core/announcement';

import { DeviceAnnouncementSettingsClient } from '../../../src/device-data/api/device-announcement-settings.client';
import type { DeviceDatabase } from '../../../src/device-data/device-data.domain';
import { IdClientFake } from '../../_fakes/id/id-client.fake';
import { emptyCopy } from './empty-copy';
import { createOpenDeviceData, createOpenDeviceLoader } from './open-device-data';

export async function openDeviceAnnouncementSettings(database: DeviceDatabase) {
  const deviceData = createOpenDeviceData(database);
  const { store, outbox } = await deviceData.whenOpen();
  const deviceLoader = createOpenDeviceLoader(deviceData, () => deviceData.notify('changeQueued'));
  const client = new DeviceAnnouncementSettingsClient({ deviceLoader, ids: new IdClientFake() });
  return {
    client,
    outbox,
    receiveCopy: (announcementSettings: AnnouncementSettings) =>
      store.replaceWithServerCopy({
        ...emptyCopy,
        announcementSettings,
        loadedAt: '2026-12-31T08:00:00.000Z',
      }),
  };
}
