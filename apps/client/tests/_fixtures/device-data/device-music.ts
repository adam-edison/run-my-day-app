import type { Playlist } from '@run-my-day/core/playlist';

import type { DeviceDatabase } from '../../../src/device-data/device-data.domain';
import { MusicCatalogClient } from '../../../src/music-library/api/music-catalog.client';
import { createOpenDeviceData } from './open-device-data';

export async function openDeviceMusic(database: DeviceDatabase) {
  const deviceData = createOpenDeviceData(database);
  const catalog = new MusicCatalogClient({ deviceData });
  const { store, outbox } = await deviceData.whenOpen();
  return {
    catalog,
    outbox,
    savePlaylists(playlists: Playlist[]): void {
      const loadedAt = '2026-12-27T08:00:00.000Z';
      const noItems = { tasks: [], routines: [], taskViews: [], blocks: [], labels: [] };
      store.replaceWithServerCopy({ ...noItems, playlists, history: [], loadedAt });
    },
  };
}
