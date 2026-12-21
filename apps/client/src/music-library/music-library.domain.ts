import type { ReadFileTags } from '@run-my-day/core/music-library';

import type { DeviceDataInterface } from '../device-data/device-data.domain';

export interface MusicCatalogClientInput {
  deviceData: DeviceDataInterface;
}

export interface MusicTagsInterface {
  readTags(file: Blob): Promise<ReadFileTags>;
}
