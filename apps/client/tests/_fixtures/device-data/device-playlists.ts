import type { Playlist } from '@run-my-day/core/playlist';
import { vi } from 'vitest';

import { DevicePlaylistClient } from '../../../src/device-data/api/device-playlist.client';
import { IdClientFake } from '../../_fakes/id/id-client.fake';
import { openDeviceDatabase } from './device-database';
import { createOpenDeviceData, createOpenDeviceLoader } from './open-device-data';

export async function openDevicePlaylists(playlists: Playlist[] = []) {
  const database = await openDeviceDatabase();
  const deviceData = createOpenDeviceData(database);
  const { store, outbox } = await deviceData.whenOpen();
  const loadedAt = '2026-12-27T08:00:00.000Z';
  const noItems = {
    tasks: [],
    routines: [],
    taskViews: [],
    blocks: [],
    labels: [],
    ownSounds: [],
    lastTaskRuns: [],
  };
  const defaultSound = { sound: 'correct' } as const;
  const announcementSettings = { announcesFreeTime: true };
  const settings = { announcementSettings, defaultSound };
  const emptyCopy = { ...noItems, playedTracks: [], history: [], ...settings, loadedAt };
  store.replaceWithServerCopy({ ...emptyCopy, playlists });
  const queueChange = vi.fn();
  const deviceLoader = createOpenDeviceLoader(deviceData, queueChange);
  const clock = { now: () => new Date('2026-12-27T08:00:00.000Z') };
  const client = new DevicePlaylistClient({ deviceLoader, ids: new IdClientFake(), clock });
  return { client, database, store, outbox, queueChange, emptyCopy };
}
