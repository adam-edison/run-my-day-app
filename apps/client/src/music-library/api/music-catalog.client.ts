import type { ChangedTrackListInterface } from '@run-my-day/core/changed-tracks-screen';
import type { TrackCatalogInterface } from '@run-my-day/core/library-screen';
import type { MusicFile, PlayableLibraryInterface } from '@run-my-day/core/music-player';
import type {
  CatalogTrack,
  MusicLibrarySummary,
  PickedMusicFolder,
} from '@run-my-day/core/music-library';
import type {
  FileScanResult,
  FolderScanResult,
  MusicCatalogInterface,
  SavedFile,
} from '@run-my-day/core/music-library-screen';
import { type ChangedTrack, toChangedTracks, type TrackFile } from '@run-my-day/core/track-file';
import { asc, count, eq, max } from 'drizzle-orm';

import type { DeviceDataInterface, DeviceTransaction } from '../../device-data/device-data.domain';
import { readPlaylistRows } from '../../device-data/device-store-rows.helpers';
import type { MusicCatalogClientInput } from '../music-library.domain';
import { readPlayableTracks, readTracks } from '../catalog-tracks';
import { finishFolderScan, startFolderScan } from '../folder-scan-state';
import { catalogTracks, musicFolders, scannedFiles, unaddedFiles } from '../music-library.schema';
import {
  markFileMissing,
  restoreMissingFile,
  removeAllFiles,
  removeFolderFiles,
  removeOtherFiles,
  saveFileVersion,
  saveScannedFile,
} from '../saved-files';
import { readInPages, ROWS_PER_READ } from '../../device-data/table-pages';
import { matchTrackFiles, readTrackFiles, updateTrackFilesWithout } from '../track-files';

export class MusicCatalogClient
  implements
    MusicCatalogInterface,
    TrackCatalogInterface,
    ChangedTrackListInterface,
    PlayableLibraryInterface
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

  async listPlayableTracks(): Promise<CatalogTrack[]> {
    const { database } = await this.deviceData.whenOpen();
    return readPlayableTracks(database);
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

  async startFolderScan(folderId: string): Promise<void> {
    const { database } = await this.deviceData.whenOpen();
    database.transaction(transaction => startFolderScan(transaction, folderId));
  }

  async readSavedFiles(folderId: string): Promise<SavedFile[]> {
    const { database } = await this.deviceData.whenOpen();
    const isInFolder = eq(scannedFiles.folderId, folderId);
    const byPath = asc(scannedFiles.path);
    const files = readInPages(offset =>
      database
        .select()
        .from(scannedFiles)
        .where(isInFolder)
        .orderBy(byPath)
        .limit(ROWS_PER_READ)
        .offset(offset)
        .all()
    );
    return files.map(({ path, size, modifiedAt }) => ({ path, version: { size, modifiedAt } }));
  }

  async saveFile({ scannedFile, version }: FileScanResult, scannedAt: string): Promise<void> {
    const { database } = await this.deviceData.whenOpen();
    const { folderId, path } = scannedFile.type === 'track' ? scannedFile.track : scannedFile.file;
    database.transaction(transaction => {
      saveScannedFile(transaction, scannedFile, scannedAt);
      saveFileVersion(transaction, { folderId, path }, version);
    });
  }

  async finishScan(results: FolderScanResult[]): Promise<void> {
    const { database } = await this.deviceData.whenOpen();
    database.transaction(transaction =>
      results.forEach(result => saveFolderResult(transaction, result))
    );
  }

  async matchPlaylistTracks(): Promise<void> {
    const { database } = await this.deviceData.whenOpen();
    database.transaction(matchTrackFiles);
  }

  async forgetFile(file: MusicFile): Promise<void> {
    const { database } = await this.deviceData.whenOpen();
    database.transaction(transaction => {
      updateTrackFilesWithout(transaction, file);
      startFolderScan(transaction, file.folderId);
      markFileMissing(transaction, file);
    });
    this.deviceData.notify('missingFilesChanged');
  }

  async restoreFile(file: MusicFile): Promise<void> {
    const { database } = await this.deviceData.whenOpen();
    const restoredCount = database.transaction(transaction =>
      restoreMissingFile(transaction, file)
    );

    if (restoredCount > 0) {
      this.deviceData.notify('missingFilesChanged');
    }
  }

  async clearTracks(): Promise<void> {
    const { database } = await this.deviceData.whenOpen();
    database.transaction(removeAllFiles);
  }
}

function saveFolderResult(transaction: DeviceTransaction, result: FolderScanResult): void {
  const { folderId } = result;
  const problem = result.type === 'read' ? null : result.problem;
  const isFolder = eq(musicFolders.id, folderId);
  transaction.update(musicFolders).set({ problem }).where(isFolder).run();

  if (result.type === 'read') {
    removeOtherFiles(transaction, folderId, new Set(result.paths));
    finishFolderScan(transaction, folderId);
  }
}
