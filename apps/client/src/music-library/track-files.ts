import { toFileKey } from '@run-my-day/core/music-player';
import {
  findFilesWithoutTrack,
  findTrackFiles,
  toOpenTracks,
  toTracksBefore,
  type TrackFile,
  type TrackFileScan,
} from '@run-my-day/core/track-file';
import { asc } from 'drizzle-orm';

import type { DeviceDatabase, DeviceTransaction } from '../device-data/device-data.domain';
import { readLoads } from '../device-data/device-load-rows.helpers';
import { readPlaylistRows, readTaskRows } from '../device-data/device-store-rows.helpers';
import { readInPages, ROWS_PER_READ, toPages } from '../device-data/table-pages';
import { readPlayableTracks } from './catalog-tracks';
import { saveEarlierDetails } from './earlier-details';
import { closeFinishedScans, readFolderScanState, readTracksBeforeScan } from './folder-scan-state';
import type { FilePlace } from './music-library.domain';
import { trackFiles } from './music-library.schema';

export function matchTrackFiles(transaction: DeviceTransaction): void {
  const after = readPlayableTracks(transaction);
  const savedTracks = readTracksBeforeScan(transaction);
  const { openFolderIds, startedFolderIds } = readFolderScanState(transaction);
  const before = toTracksBefore({ after, savedTracks, folderIds: openFolderIds });
  saveEarlierDetails(transaction, { before, after });
  updateTrackFiles(transaction, { before, after }, findTrackFiles);
  const openTracks = toOpenTracks({ after, savedTracks, folderIds: startedFolderIds });
  closeFinishedScans(transaction, openTracks);
}

export function updateTrackFilesWithout(transaction: DeviceTransaction, file: FilePlace): void {
  const before = readPlayableTracks(transaction);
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

function updateTrackFiles(
  transaction: DeviceTransaction,
  { before, after }: Pick<TrackFileScan, 'before' | 'after'>,
  findFiles: (scan: TrackFileScan) => TrackFile[]
): void {
  if (!readLoads(transaction).some(load => load.hasPlaylists)) {
    return;
  }

  const playlistEntries = readPlaylistRows(transaction).flatMap(row => row.playlist.entries);
  const steps = readTaskRows(transaction).flatMap(row => row.task.steps);
  const startSounds = steps.flatMap(step => step.startSounds ?? []);
  const stepTracks = startSounds.filter(sound => sound.type === 'track');
  const entries = [...playlistEntries, ...stepTracks];
  const savedFiles = readTrackFiles(transaction);
  const files = findFiles({ entries, savedFiles, before, after });
  transaction.delete(trackFiles).run();
  toPages(files).forEach(page => transaction.insert(trackFiles).values(page).run());
}
