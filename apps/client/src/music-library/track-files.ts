import type { CatalogTrack } from '@run-my-day/core/music-library';
import { findTrackFiles, type TrackFile, type TrackFileScan } from '@run-my-day/core/track-file';
import { asc } from 'drizzle-orm';

import type { DeviceDatabase, DeviceTransaction } from '../device-data/device-data.domain';
import { readLoads, readPlaylistRows } from '../device-data/device-store-rows.helpers';
import { catalogTracks, trackFiles } from './music-library.schema';
import { readInPages, ROWS_PER_READ, toPages } from '../device-data/table-pages';

export function updateTrackFiles(
  transaction: DeviceTransaction,
  { before, after }: Pick<TrackFileScan, 'before' | 'after'>
): void {
  if (!readLoads(transaction).some(load => load.hasPlaylists)) {
    return;
  }

  const entries = readPlaylistRows(transaction).flatMap(row => row.playlist.entries);
  const savedFiles = readTrackFiles(transaction);
  const files = findTrackFiles({ entries, savedFiles, before, after });
  transaction.delete(trackFiles).run();
  toPages(files).forEach(page => transaction.insert(trackFiles).values(page).run());
}

export function readTrackFiles(database: DeviceDatabase | DeviceTransaction): TrackFile[] {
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
