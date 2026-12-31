import type { ScannedTrack } from '@run-my-day/core/music-library';
import type { Playlist } from '@run-my-day/core/playlist';
import { screen, userEvent, within } from '@testing-library/react-native';

import { MusicSoundFake } from '../../_fakes/music-player/music-sound.fake';
import { PlaylistApiFake } from '../../_fakes/playlist/playlist-api.fake';
import { createAppClientsFake } from '../app-clients.fake';
import { openDeviceDatabase } from '../device-data/device-database';
import { openDeviceMusic } from '../device-data/device-music';
import { openTasks } from '../task/task-routes';
import { saveFinishedScan } from './saved-tracks';

export async function openLibraryOnDevice(tracks: ScannedTrack[], playlists: Playlist[] = []) {
  const device = await openDeviceMusic(await openDeviceDatabase());
  const { catalog, deviceData, trackPlays } = device;
  device.savePlaylists(playlists);
  await catalog.addFolder({ id: 'music', name: 'Music' });
  await saveFinishedScan(catalog, tracks, '2026-12-01T08:00:00.000Z');
  const musicSound = new MusicSoundFake();
  const playlistApi = new PlaylistApiFake(playlists);
  const music = { musicCatalog: catalog, playlistApi, trackPlays, musicSound };
  const clients = createAppClientsFake(music);
  await openTasks({ ...clients, deviceData }, '/library');
  await screen.findByRole('button', { name: 'More' });
  return { ...device, musicSound, user: userEvent.setup() };
}

export function getTrackDetail(label: string) {
  const details = within(screen.getByLabelText('Track details'));
  return within(details.getByLabelText(label));
}
