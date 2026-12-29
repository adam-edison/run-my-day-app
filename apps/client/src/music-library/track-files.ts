import type { CatalogTrack } from '@run-my-day/core/music-library';
import { findTrackFiles, type TrackFile } from '@run-my-day/core/track-file';
import { asc } from 'drizzle-orm';

import type { DeviceDatabase, DeviceTransaction } from '../device-data/device-data.domain';
import { readLoads, readPlaylistRows } from '../device-data/device-store-rows.helpers';
import { catalogTracks, trackFiles } from './music-library.schema';
import { readInPages, ROWS_PER_READ, toPages } from '../device-data/table-pages';

export async function updateTrackFiles(database: DeviceDatabase): Promise<void> {
  if (!readLoads(database).some(load => load.hasPlaylists)) {
    return;
  }

  const entries = readPlaylistRows(database).flatMap(row => row.playlist.entries);
  const savedFiles = readTrackFiles(database);
  const files = await findTrackFiles({ entries, savedFiles, tracks: readTracks(database) });
  database.transaction(transaction => {
    transaction.delete(trackFiles).run();
    toPages(files).forEach(page => transaction.insert(trackFiles).values(page).run());
  });
}

export function readTrackFiles(database: DeviceDatabase): TrackFile[] {
  const byEntry = asc(trackFiles.entryId);
  return readInPages(offset =>
    database.select().from(trackFiles).orderBy(byEntry).limit(ROWS_PER_READ).offset(offset).all()
  );
}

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
