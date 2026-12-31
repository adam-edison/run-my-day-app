import type { ChangedTrackListInterface } from '@run-my-day/core/changed-tracks-screen';
import type { TrackCatalogInterface } from '@run-my-day/core/library-screen';
import {
  type CatalogTrack,
  type MusicLibrarySummary,
  type PickedMusicFolder,
  toCatalogTracks,
} from '@run-my-day/core/music-library';
import type {
  FolderScanResult,
  MusicCatalogInterface,
} from '@run-my-day/core/music-library-screen';
import {
  type ChangedTrack,
  type LibraryFilesInterface,
  toChangedTracks,
  type TrackFile,
} from '@run-my-day/core/track-file';
import { asc, count, eq, max } from 'drizzle-orm';

import type { DeviceDataInterface, DeviceTransaction } from '../../device-data/device-data.domain';
import { readPlaylistRows } from '../../device-data/device-store-rows.helpers';
import type { MusicCatalogClientInput } from '../music-library.domain';
import { saveEarlierDetails } from '../earlier-details';
import { catalogTracks, musicFolders, unaddedFiles } from '../music-library.schema';
import { readInPages, ROWS_PER_READ, toPages } from '../../device-data/table-pages';
import { readTrackFiles, readTracks, updateTrackFiles } from '../track-files';

export class MusicCatalogClient
  implements
    MusicCatalogInterface,
    TrackCatalogInterface,
    ChangedTrackListInterface,
    LibraryFilesInterface
{
  private readonly deviceData: DeviceDataInterface;

  constructor({ deviceData }: MusicCatalogClientInput) {
    this.deviceData = deviceData;
  }

  async readSummary(): Promise<MusicLibrarySummary> {
    const { database } = await this.deviceData.whenOpen();
    const byAddedOrder = asc(musicFolders.addedOrder);
    const byPath = asc(unaddedFiles.path);
    const folders = database
      .select({ id: musicFolders.id, name: musicFolders.name, problem: musicFolders.problem })
      .from(musicFolders)
      .orderBy(byAddedOrder)
      .all();
    const isInFolder = eq(unaddedFiles.folderId, musicFolders.id);
    const files = readInPages(offset =>
      database
        .select({
          folderId: unaddedFiles.folderId,
          path: unaddedFiles.path,
          reason: unaddedFiles.reason,
        })
        .from(unaddedFiles)
        .innerJoin(musicFolders, isInFolder)
        .orderBy(byAddedOrder, byPath)
        .limit(ROWS_PER_READ)
        .offset(offset)
        .all()
    );
    const trackCount = count();
    const trackTotal = database.select({ trackCount }).from(catalogTracks).get();
    return { folders, trackCount: trackTotal?.trackCount ?? 0, unaddedFiles: files };
  }

  async listTracks(): Promise<CatalogTrack[]> {
    const { database } = await this.deviceData.whenOpen();
    return readTracks(database);
  }

  async listTrackFiles(): Promise<TrackFile[]> {
    const { database } = await this.deviceData.whenOpen();
    return readTrackFiles(database);
  }

  async listChangedTracks(): Promise<ChangedTrack[]> {
    const { database } = await this.deviceData.whenOpen();
    const playlists = readPlaylistRows(database).map(row => row.playlist);
    const files = readTrackFiles(database);
    return toChangedTracks(playlists, files);
  }

  async addFolder(folder: PickedMusicFolder): Promise<void> {
    const { database } = await this.deviceData.whenOpen();
    database.transaction(transaction => {
      const lastOrder = max(musicFolders.addedOrder);
      const last = transaction.select({ lastOrder }).from(musicFolders).get();
      const addedOrder = (last?.lastOrder ?? 0) + 1;
      transaction
        .insert(musicFolders)
        .values({ ...folder, addedOrder })
        .run();
    });
  }

  async removeFolder(folderId: string): Promise<void> {
    const { database } = await this.deviceData.whenOpen();
    const isFolder = eq(musicFolders.id, folderId);
    database.transaction(transaction => {
      removeFolderFiles(transaction, folderId);
      transaction.delete(musicFolders).where(isFolder).run();
    });
  }

  async saveScan(results: FolderScanResult[], scannedAt: string): Promise<void> {
    const { database } = await this.deviceData.whenOpen();
    database.transaction(transaction => {
      const before = readTracks(transaction);
      results.forEach(result => saveFolderScan(transaction, result, scannedAt));
      const after = readTracks(transaction);
      saveEarlierDetails(transaction, { before, after });
      updateTrackFiles(transaction, { before, after });
    });
  }
}

function saveFolderScan(
  transaction: DeviceTransaction,
  result: FolderScanResult,
  scannedAt: string
): void {
  const problem = result.type === 'read' ? null : result.problem;
  const isFolder = eq(musicFolders.id, result.folderId);
  transaction.update(musicFolders).set({ problem }).where(isFolder).run();

  if (result.type === 'notOpened') {
    return;
  }

  const addedAtByPath = readAddedDates(transaction, result.folderId);
  const tracks = toCatalogTracks(result.tracks, { addedAtByPath, scannedAt });
  removeFolderFiles(transaction, result.folderId);
  toPages(tracks).forEach(page => transaction.insert(catalogTracks).values(page).run());
  toPages(result.unaddedFiles).forEach(page => transaction.insert(unaddedFiles).values(page).run());
}

function readAddedDates(transaction: DeviceTransaction, folderId: string): Map<string, string> {
  const isInFolder = eq(catalogTracks.folderId, folderId);
  const byPath = asc(catalogTracks.path);
  const rows = readInPages(offset =>
    transaction
      .select({ path: catalogTracks.path, addedAt: catalogTracks.addedAt })
      .from(catalogTracks)
      .where(isInFolder)
      .orderBy(byPath)
      .limit(ROWS_PER_READ)
      .offset(offset)
      .all()
  );
  const pairs = rows.map(({ path, addedAt }) => [path, addedAt] as const);
  return new Map(pairs);
}

function removeFolderFiles(transaction: DeviceTransaction, folderId: string): void {
  const isTrackInFolder = eq(catalogTracks.folderId, folderId);
  const isUnaddedInFolder = eq(unaddedFiles.folderId, folderId);
  transaction.delete(catalogTracks).where(isTrackInFolder).run();
  transaction.delete(unaddedFiles).where(isUnaddedInFolder).run();
}
