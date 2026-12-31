import { describe, expect, it } from 'vitest';

import { openDeviceDatabase } from '../../_fixtures/device-data/device-database';
import { openDeviceMusic } from '../../_fixtures/device-data/device-music';
import { toCatalogTrack } from '../../_fixtures/music-library/catalog-track';
import { toScannedTrack } from '../../_fixtures/music-library/scanned-track';
import { saveFinishedScan } from '../../_fixtures/music-library/saved-tracks';
import { readPlayCount } from '../../_fixtures/music-library/track-plays';
import { toTestPlaylist } from '../../_fixtures/playlist/device-playlist';

const slowKettle = {
  title: 'Slow Kettle',
  artist: 'Mara Lindqvist',
  album: 'Tides',
  lengthInSeconds: 227,
};

describe('the plays of tracks on SQLite', () => {
  it('counts a play without a connection after the app opens again, and waits to send it', async () => {
    const database = await openDeviceDatabase();
    const { trackPlays } = await openDeviceMusic(database);
    const track = { ...slowKettle, fileName: 'slow-kettle.mp3' };
    const file = toCatalogTrack('slow-kettle.mp3', slowKettle);

    await trackPlays.recordPlay(track);
    const reopened = await openDeviceMusic(database);

    expect(await reopened.trackPlays.readFilePlays(file)).toEqual({
      playCount: 1,
      lastPlayedAt: '2026-12-18T06:00:00.000Z',
    });
    expect(reopened.outbox.readQueuedEntries()).toMatchObject([
      { change: { type: 'recordPlay', request: { playedAt: '2026-12-18T06:00:00.000Z', track } } },
    ]);
  });

  it('adds its own play to the plays from the server, and keeps it when a copy arrives before it is sent', async () => {
    const { trackPlays, savePlaylists } = await openDeviceMusic(await openDeviceDatabase());
    const track = { ...slowKettle, fileName: 'slow-kettle.mp3' };
    const file = toCatalogTrack('slow-kettle.mp3', slowKettle);
    const played = [{ track, playCount: 4, lastPlayedAt: '2026-12-28T06:00:00.000Z' }];
    savePlaylists([], played);

    await trackPlays.recordPlay(track);
    const replacement = savePlaylists([], played);

    expect(replacement).toBe('keptForQueuedChanges');
    expect(await trackPlays.readFilePlays(file)).toEqual({
      playCount: 5,
      lastPlayedAt: '2026-12-28T06:00:00.000Z',
    });
  });

  it('keeps 4 plays after a new name and a new album, and shows 0 after both change at once', async () => {
    const { catalog, trackPlays, savePlaylists } = await openDeviceMusic(
      await openDeviceDatabase()
    );
    const track = { ...slowKettle, fileName: 'slow-kettle.mp3' };
    savePlaylists([], [{ track, playCount: 4, lastPlayedAt: '2026-12-17T06:00:00.000Z' }]);
    await catalog.addFolder({ id: 'music', name: 'Music' });
    const first = { ...toScannedTrack('music', 'slow-kettle.mp3'), ...slowKettle };
    const renamed = { ...first, path: 'Tea/07 Slow Kettle.mp3' };
    const retagged = { ...renamed, album: 'High Tides' };
    const replaced = { ...retagged, path: 'kettle.mp3', title: 'Fast Kettle' };

    await saveFinishedScan(catalog, [first], '2026-12-18T08:00:00.000Z');
    await saveFinishedScan(catalog, [renamed], '2026-12-19T08:00:00.000Z');
    const afterRename = await readPlayCount(trackPlays, renamed);
    await saveFinishedScan(catalog, [retagged], '2026-12-20T08:00:00.000Z');
    const afterRetag = await readPlayCount(trackPlays, retagged);
    await saveFinishedScan(catalog, [replaced], '2026-12-21T08:00:00.000Z');

    expect(afterRename).toBe(4);
    expect(afterRetag).toBe(4);
    expect(await readPlayCount(trackPlays, replaced)).toBe(0);
  });

  it('keeps the plays when a renamed file comes back after its folder was removed', async () => {
    const { catalog, trackPlays, savePlaylists } = await openDeviceMusic(
      await openDeviceDatabase()
    );
    const track = { ...slowKettle, fileName: 'slow-kettle.mp3' };
    savePlaylists([], [{ track, playCount: 4, lastPlayedAt: '2026-12-17T06:00:00.000Z' }]);
    await catalog.addFolder({ id: 'music', name: 'Music' });
    const first = { ...toScannedTrack('music', 'slow-kettle.mp3'), ...slowKettle };
    const renamed = { ...first, path: 'renamed.mp3' };
    await saveFinishedScan(catalog, [first], '2026-12-18T08:00:00.000Z');
    await saveFinishedScan(catalog, [renamed], '2026-12-19T08:00:00.000Z');

    await catalog.removeFolder('music');
    await catalog.addFolder({ id: 'music', name: 'Music' });
    await saveFinishedScan(catalog, [renamed], '2026-12-20T08:00:00.000Z');

    const plays = await trackPlays.readFilePlays(toCatalogTrack('renamed.mp3', slowKettle));
    expect(plays.playCount).toBe(4);
  });

  it('shows the plays of a playlist track for the live album that this device plays for it', async () => {
    const { catalog, trackPlays, savePlaylists } = await openDeviceMusic(
      await openDeviceDatabase()
    );
    const track = { ...slowKettle, fileName: 'slow-kettle.mp3' };
    const kitchen = toTestPlaylist('Kitchen', [track]);
    savePlaylists([kitchen], [{ track, playCount: 4, lastPlayedAt: '2026-12-17T06:00:00.000Z' }]);
    await catalog.addFolder({ id: 'music', name: 'Music' });
    const live = { ...slowKettle, album: 'Live', lengthInSeconds: 300 };
    const liveFile = { ...toScannedTrack('music', 'live.flac'), ...live };

    await saveFinishedScan(catalog, [liveFile], '2026-12-18T08:00:00.000Z');

    const plays = await trackPlays.readFilePlays(toCatalogTrack('live.flac', live));
    expect(plays.playCount).toBe(4);
  });

  it('still shows the 4 plays of a playlist track for its file after the file is gone', async () => {
    const { catalog, trackPlays, savePlaylists } = await openDeviceMusic(
      await openDeviceDatabase()
    );
    const track = { ...slowKettle, fileName: 'slow-kettle.mp3' };
    const played = [{ track, playCount: 4, lastPlayedAt: '2026-12-17T06:00:00.000Z' }];
    savePlaylists([toTestPlaylist('Kitchen', [track])], played);
    await catalog.addFolder({ id: 'music', name: 'Music' });
    const live = { ...toScannedTrack('music', 'live.mp3'), ...slowKettle, album: 'Live' };
    await saveFinishedScan(catalog, [live], '2026-12-18T06:00:00.000Z');

    await catalog.forgetFile({ folderId: 'music', path: 'live.mp3' });

    const [missing] = await catalog.listTracks();
    expect(missing).toMatchObject({ path: 'live.mp3', isMissing: true });
    const file = toCatalogTrack('live.mp3', { ...slowKettle, album: 'Live' });
    expect(await trackPlays.readFilePlays(file)).toMatchObject({ playCount: 4 });
  });
});
