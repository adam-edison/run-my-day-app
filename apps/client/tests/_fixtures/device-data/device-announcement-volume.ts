import { DeviceAnnouncementVolumeClient } from '../../../src/device-data/api/device-announcement-volume.client';
import type { DeviceDatabase } from '../../../src/device-data/device-data.domain';
import { openWatchedDevice } from './open-device-data';

export async function openDeviceAnnouncementVolume(database: DeviceDatabase) {
  const { deviceData, deviceLoader, ...stores } = await openWatchedDevice(database);
  return { client: new DeviceAnnouncementVolumeClient({ deviceData, deviceLoader }), ...stores };
}
