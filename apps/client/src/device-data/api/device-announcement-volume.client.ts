import { type AnnouncementVolumes, toAnnouncementVolumes } from '@run-my-day/core/announcement';

import type {
  AnnouncementVolumeApiInterface,
  DeviceAnnouncementVolumeClientInput,
} from '../../announcement/announcement-volume.domain';
import { deviceAnnouncementVolume } from '../device-data.schema';

const VOLUME_ROW_ID = 1;

export class DeviceAnnouncementVolumeClient implements AnnouncementVolumeApiInterface {
  private readonly device: DeviceAnnouncementVolumeClientInput;

  constructor(device: DeviceAnnouncementVolumeClientInput) {
    this.device = device;
  }

  async readVolumes(): Promise<AnnouncementVolumes> {
    const { database } = await this.device.deviceLoader.whenOpen();
    const saved = database.select().from(deviceAnnouncementVolume).get();
    return toAnnouncementVolumes(saved);
  }

  async saveVolumes(change: Partial<AnnouncementVolumes>): Promise<void> {
    const { deviceData, deviceLoader } = this.device;
    const { database } = await deviceLoader.whenOpen();
    database
      .insert(deviceAnnouncementVolume)
      .values({ id: VOLUME_ROW_ID, ...change })
      .onConflictDoUpdate({ target: deviceAnnouncementVolume.id, set: change })
      .run();
    deviceData.notify('volumeChanged');
  }
}
