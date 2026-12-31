import type { AnnouncementVolumes } from '@run-my-day/core/announcement';

import type { AnnouncementVolumeApiInterface } from '../../../src/announcement/announcement-volume.domain';

export class AnnouncementVolumeApiFake implements AnnouncementVolumeApiInterface {
  async readVolumes(): Promise<AnnouncementVolumes> {
    return { voice: 100, defaultSound: 100 };
  }

  async saveVolumes(): Promise<void> {
    return undefined;
  }
}
