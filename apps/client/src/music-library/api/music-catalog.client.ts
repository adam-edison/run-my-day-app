import type {
  CatalogTrack,
  MusicFolder,
  MusicLibrarySummary,
} from '@run-my-day/core/music-library';
import type { MusicCatalogInterface } from '@run-my-day/core/music-library-screen';
import { asc, count, eq, max } from 'drizzle-orm';

import type { DeviceDataInterface } from '../../device-data/device-data.domain';
import type { MusicCatalogClientInput } from '../music-library.domain';
import { catalogTracks, musicFolders } from '../music-library.schema';

const ROWS_PER_INSERT = 50;

export class MusicCatalogClient implements MusicCatalogInterface {
  private readonly deviceData: DeviceDataInterface;

  constructor({ deviceData }: MusicCatalogClientInput) {
    this.deviceData = deviceData;
  }

  async readSummary(): Promise<MusicLibrarySummary> {
    const { database } = await this.deviceData.whenOpen();
    const byAddedOrder = asc(musicFolders.addedOrder);
    const folders = database
      .select({ id: musicFolders.id, name: musicFolders.name })
      .from(musicFolders)
      .orderBy(byAddedOrder)
      .all();
    const trackCount = count();
    const [trackTotal] = database.select({ trackCount }).from(catalogTracks).all();
    return { folders, trackCount: trackTotal?.trackCount ?? 0 };
  }

  async addFolder(folder: MusicFolder): Promise<void> {
    const { database } = await this.deviceData.whenOpen();
    database.transaction(transaction => {
      const [last] = transaction
        .select({ addedOrder: max(musicFolders.addedOrder) })
        .from(musicFolders)
        .all();
      const addedOrder = (last?.addedOrder ?? 0) + 1;
      transaction
        .insert(musicFolders)
        .values({ ...folder, addedOrder })
        .run();
    });
  }

  async removeFolder(folderId: string): Promise<void> {
    const { database } = await this.deviceData.whenOpen();
    const isFolder = eq(musicFolders.id, folderId);
    const isInFolder = eq(catalogTracks.folderId, folderId);
    database.transaction(transaction => {
      transaction.delete(catalogTracks).where(isInFolder).run();
      transaction.delete(musicFolders).where(isFolder).run();
    });
  }

  async replaceFolderTracks(folderId: string, tracks: CatalogTrack[]): Promise<void> {
    const { database } = await this.deviceData.whenOpen();
    database.transaction(transaction => {
      const isInFolder = eq(catalogTracks.folderId, folderId);
      transaction.delete(catalogTracks).where(isInFolder).run();

      for (let start = 0; start < tracks.length; start += ROWS_PER_INSERT) {
        const rows = tracks.slice(start, start + ROWS_PER_INSERT);
        transaction.insert(catalogTracks).values(rows).run();
      }
    });
  }
}
