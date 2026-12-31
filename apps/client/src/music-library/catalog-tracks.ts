import type { CatalogTrack } from '@run-my-day/core/music-library';
import { asc } from 'drizzle-orm';

import type { DeviceDatabase, DeviceTransaction } from '../device-data/device-data.domain';
import { readInPages, ROWS_PER_READ } from '../device-data/table-pages';
import { catalogTracks } from './music-library.schema';

export function readTracks(database: DeviceDatabase | DeviceTransaction): CatalogTrack[] {
  const byFile = [asc(catalogTracks.folderId), asc(catalogTracks.path)];
  return readInPages(offset =>
    database
      .select()
      .from(catalogTracks)
      .orderBy(...byFile)
      .limit(ROWS_PER_READ)
      .offset(offset)
      .all()
  );
}

export function readPlayableTracks(database: DeviceDatabase | DeviceTransaction): CatalogTrack[] {
  return readTracks(database).filter(track => !track.isMissing);
}
