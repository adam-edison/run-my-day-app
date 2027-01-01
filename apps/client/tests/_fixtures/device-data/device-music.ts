import type { Playlist } from '@run-my-day/core/playlist';
import type { PlayedTrack } from '@run-my-day/core/track-play';

import { DeviceTrackPlayClient } from '../../../src/device-data/api/device-track-play.client';
import type { DeviceDatabase } from '../../../src/device-data/device-data.domain';
import { MusicCatalogClient } from '../../../src/music-library/api/music-catalog.client';
import { ClockClientFake } from '../../_fakes/clock/clock-client.fake';
import { IdClientFake } from '../../_fakes/id/id-client.fake';
import { createOpenDeviceData, createOpenDeviceLoader } from './open-device-data';

export async function openDeviceMusic(database: DeviceDatabase) {
  const deviceData = createOpenDeviceData(database);
  const catalog = new MusicCatalogClient({ deviceData });
  const { store, outbox } = await deviceData.whenOpen();
  const deviceLoader = createOpenDeviceLoader(deviceData, () => deviceData.notify('changeQueued'));
  const clock = new ClockClientFake(new Date('2026-12-18T06:00:00.000Z'));
  const trackPlays = new DeviceTrackPlayClient({ deviceLoader, ids: new IdClientFake(), clock });
  return {
    catalog,
    deviceData,
    outbox,
    store,
    trackPlays,
    savePlaylists(playlists: Playlist[], playedTracks: PlayedTrack[] = []) {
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
      const others = { ...noItems, history: [] };
      return store.replaceWithServerCopy({
        ...others,
        playlists,
        playedTracks,
        announcementSettings: { announcesFreeTime: true },
        defaultSound: { sound: 'correct' },
        loadedAt,
      });
    },
  };
}
