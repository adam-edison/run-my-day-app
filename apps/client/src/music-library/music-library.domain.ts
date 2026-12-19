import type { ReadFileTags } from '@run-my-day/core/music-library';

import type { DeviceDatabaseInterface } from '../device-database/device-database.domain';

export interface MusicCatalogClientInput {
  deviceDatabase: DeviceDatabaseInterface;
}

export interface MusicTagsInterface {
  readTags(file: Blob): Promise<ReadFileTags>;
}
