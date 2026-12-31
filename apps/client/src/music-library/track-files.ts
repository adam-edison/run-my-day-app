import type { CatalogTrack } from '@run-my-day/core/music-library';
import { toFileKey } from '@run-my-day/core/music-player';
import {
  findFilesWithoutTrack,
  findTrackFiles,
  toOpenChanges,
  toTracksBefore,
  type TrackFile,
  type TrackFileScan,
} from '@run-my-day/core/track-file';
import { asc } from 'drizzle-orm';

import type { DeviceDatabase, DeviceTransaction } from '../device-data/device-data.domain';
import { readLoads, readPlaylistRows } from '../device-data/device-store-rows.helpers';
import { readInPages, ROWS_PER_READ, toPages } from '../device-data/table-pages';
import { saveEarlierDetails } from './earlier-details';
import { readFileChanges, replaceFileChanges } from './file-changes';
import type { FilePlace } from './music-library.domain';
import { catalogTracks, trackFiles } from './music-library.schema';

export function matchTrackFiles(transaction: DeviceTransaction): void {
  const after = readTracks(transaction);
  const changes = readFileChanges(transaction);
  const before = toTracksBefore(after, changes);
  saveEarlierDetails(transaction, { before, after });
  updateTrackFiles(transaction, { before, after }, findTrackFiles);
  const openChanges = toOpenChanges(after, changes);
  replaceFileChanges(transaction, openChanges);
}

export function updateTrackFilesWithout(transaction: DeviceTransaction, file: FilePlace): void {
  const before = readTracks(transaction);
  const goneKey = toFileKey(file);
  const after = before.filter(track => toFileKey(track) !== goneKey);
  updateTrackFiles(transaction, { before, after }, findFilesWithoutTrack);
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

function updateTrackFiles(
  transaction: DeviceTransaction,
  { before, after }: Pick<TrackFileScan, 'before' | 'after'>,
  findFiles: (scan: TrackFileScan) => TrackFile[]
): void {
  if (!readLoads(transaction).some(load => load.hasPlaylists)) {
    return;
  }

  const entries = readPlaylistRows(transaction).flatMap(row => row.playlist.entries);
  const savedFiles = readTrackFiles(transaction);
  const files = findFiles({ entries, savedFiles, before, after });
  transaction.delete(trackFiles).run();
  toPages(files).forEach(page => transaction.insert(trackFiles).values(page).run());
}
