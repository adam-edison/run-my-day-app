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
  findTrackFiles,
  toChangedTracks,
  type TrackFile,
} from '@run-my-day/core/track-file';
import { asc, count, eq, max } from 'drizzle-orm';

import type {
  DeviceDatabase,
  DeviceDataInterface,
  DeviceTransaction,
} from '../../device-data/device-data.domain';
import { readLoads, readPlaylistRows } from '../../device-data/device-store-rows.helpers';
import type { MusicCatalogClientInput } from '../music-library.domain';
import { catalogTracks, musicFolders, trackFiles, unaddedFiles } from '../music-library.schema';

const ROWS_PER_INSERT = 50;
const ROWS_PER_READ = 500;

export class MusicCatalogClient
  implements MusicCatalogInterface, TrackCatalogInterface, ChangedTrackListInterface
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
    database.transaction(transaction =>
      results.forEach(result => saveFolderScan(transaction, result, scannedAt))
    );
    await updateTrackFiles(database);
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

async function updateTrackFiles(database: DeviceDatabase): Promise<void> {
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

function readTrackFiles(database: DeviceDatabase | DeviceTransaction): TrackFile[] {
  const byEntry = asc(trackFiles.entryId);
  return readInPages(offset =>
    database.select().from(trackFiles).orderBy(byEntry).limit(ROWS_PER_READ).offset(offset).all()
  );
}

function readTracks(database: DeviceDatabase | DeviceTransaction): CatalogTrack[] {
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

function readInPages<Row>(readPage: (offset: number) => Row[]): Row[] {
  const rows: Row[] = [];
  let page: Row[];

  do {
    page = readPage(rows.length);
    rows.push(...page);
  } while (page.length === ROWS_PER_READ);

  return rows;
}

function toPages<Row>(rows: Row[]): Row[][] {
  const pageCount = Math.ceil(rows.length / ROWS_PER_INSERT);
  return Array.from({ length: pageCount }, (_, page) =>
    rows.slice(page * ROWS_PER_INSERT, (page + 1) * ROWS_PER_INSERT)
  );
}
