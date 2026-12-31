import type { Playlist } from '@run-my-day/core/playlist';
import { findPlaylistFiles } from '@run-my-day/core/track-file';

import type { MusicCatalogClient } from '../../../src/music-library/api/music-catalog.client';
import { openDeviceDatabase } from '../device-data/device-database';
import { openDeviceMusic } from '../device-data/device-music';

export async function openPlaylistCatalog(playlist: Playlist): Promise<MusicCatalogClient> {
  const { catalog, savePlaylists } = await openDeviceMusic(await openDeviceDatabase());
  savePlaylists([playlist]);
  await catalog.addFolder({ id: 'music', name: 'Music' });
  return catalog;
}

export async function listPlayedPaths(
  catalog: MusicCatalogClient,
  { entries }: Playlist
): Promise<string[]> {
  const tracks = await catalog.listPlayableTracks();
  const savedFiles = await catalog.listTrackFiles();
  const files = findPlaylistFiles({ entries, savedFiles, tracks });
  return [...files.values()].map(file => file.path);
}
