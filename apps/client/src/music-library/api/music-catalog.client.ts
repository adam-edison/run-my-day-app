import type { TrackCatalogInterface } from '@run-my-day/core/library-screen';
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
import { asc, count, eq, max } from 'drizzle-orm';

import type { DeviceDataInterface } from '../../device-data/device-data.domain';
import type { MusicCatalogClientInput } from '../music-library.domain';
import { catalogTracks, musicFolders, scannedFiles, unaddedFiles } from '../music-library.schema';
import {
  removeAllFiles,
  removeFolderFiles,
  removeOtherFiles,
  saveFileVersion,
  saveScannedFile,
} from '../saved-files';
import { readInPages, ROWS_PER_READ } from '../table-pages';

export class MusicCatalogClient implements MusicCatalogInterface, TrackCatalogInterface {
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

  async saveFolder(result: FolderScanResult): Promise<void> {
    const { database } = await this.deviceData.whenOpen();
    const { folderId } = result;
    const problem = result.type === 'read' ? null : result.problem;
    const isFolder = eq(musicFolders.id, folderId);
    database.transaction(transaction => {
      transaction.update(musicFolders).set({ problem }).where(isFolder).run();

      if (result.type === 'read') {
        removeOtherFiles(transaction, folderId, new Set(result.paths));
      }
    });
  }

  async clearTracks(): Promise<void> {
    const { database } = await this.deviceData.whenOpen();
    database.transaction(removeAllFiles);
  }
}
