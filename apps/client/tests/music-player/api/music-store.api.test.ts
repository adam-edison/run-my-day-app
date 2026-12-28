import { describe, expect, it } from 'vitest';

import { MusicStoreClient } from '../../../src/music-player/api/music-store.client';
import { openDeviceDatabase } from '../../_fixtures/device-data/device-database';
import { createOpenDeviceData } from '../../_fixtures/device-data/open-device-data';
import { toQueuedTrack } from '../../_fixtures/music-player/queued-track';

describe('the kept music on SQLite', () => {
  it('has no music before anything played', async () => {
    const deviceData = createOpenDeviceData(await openDeviceDatabase());

    await expect(new MusicStoreClient({ deviceData }).readMusic()).resolves.toEqual([]);
  });

  it('gives back the tracks, the playlist, and the place for the next opening of the app', async () => {
    const deviceData = createOpenDeviceData(await openDeviceDatabase());
    const store = new MusicStoreClient({ deviceData });
    const source = { type: 'playlist' as const, playlistId: 'kitchen' };
    const tracks = [toQueuedTrack('Sunday Socks'), toQueuedTrack('Second Cup')];

    await store.saveTracks({ source, tracks });
    await store.savePlace({ index: 1, seconds: 63.5, heldByRun: 'morning-run' });

    const reopened = new MusicStoreClient({ deviceData });
    await expect(reopened.readMusic()).resolves.toEqual([
      { source, tracks, index: 1, seconds: 63.5, heldByRun: 'morning-run' },
    ]);
  });

  it('replaces the music with 1,201 other tracks, and keeps their order', async () => {
    const deviceData = createOpenDeviceData(await openDeviceDatabase());
    const store = new MusicStoreClient({ deviceData });
    const source = { type: 'library' as const };
    const tracks = Array.from({ length: 1201 }, (_, index) => toQueuedTrack(`Track ${index}`));
    await store.saveTracks({ source, tracks: [toQueuedTrack('Sunday Socks')] });
    await store.savePlace({ index: 0, seconds: 90, heldByRun: null });

    await store.saveTracks({ source, tracks });

    await expect(store.readMusic()).resolves.toEqual([
      { source, tracks, index: 0, seconds: 0, heldByRun: null },
    ]);
  });

  it('forgets the music, and a place that arrives later brings nothing back', async () => {
    const deviceData = createOpenDeviceData(await openDeviceDatabase());
    const store = new MusicStoreClient({ deviceData });
    const tracks = [toQueuedTrack('Sunday Socks')];
    await store.saveTracks({ source: { type: 'library' }, tracks });

    await store.removeMusic();
    await store.savePlace({ index: 0, seconds: 12, heldByRun: null });

    await expect(store.readMusic()).resolves.toEqual([]);
  });
});
