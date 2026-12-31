import { describe, expect, it } from 'vitest';

import { listPlayedPaths, openPlaylistCatalog } from '../../_fixtures/music-library/played-files';
import { saveFinishedScan, saveTracks } from '../../_fixtures/music-library/saved-tracks';
import { toScannedTrack } from '../../_fixtures/music-library/scanned-track';
import { toTestPlaylist, toTestTrack } from '../../_fixtures/playlist/device-playlist';

const { fileName, ...tags } = toTestTrack('Open Road');

const openRoad = { ...toScannedTrack('music', fileName), ...tags };

const liveOpenRoad = { ...openRoad, path: 'live.mp3', album: 'Live', lengthInSeconds: 290 };

const kitchen = toTestPlaylist('Kitchen', [toTestTrack('Open Road')]);

describe('the files that change during a scan, and the files that are gone before one', () => {
  it('plays no other recording for a track whose file is forgotten, and keeps the track in the library as missing', async () => {
    const catalog = await openPlaylistCatalog(kitchen);
    await saveFinishedScan(catalog, [openRoad, liveOpenRoad], '2026-12-21T09:00:00.000Z');

    await catalog.forgetFile({ folderId: 'music', path: fileName });

    const tracks = await catalog.listTracks();
    expect(tracks).toMatchObject([
      { path: 'live.mp3', isMissing: false },
      { path: fileName, isMissing: true },
    ]);
    expect(await listPlayedPaths(catalog, kitchen)).toEqual([]);
  });

  it('plays a forgotten file again after a scan finds it under a new name', async () => {
    const catalog = await openPlaylistCatalog(kitchen);
    await saveFinishedScan(catalog, [openRoad], '2026-12-21T09:00:00.000Z');
    await catalog.forgetFile({ folderId: 'music', path: fileName });

    const renamed = { ...openRoad, path: 'moved/road.mp3' };
    await saveFinishedScan(catalog, [renamed], '2026-12-22T09:00:00.000Z');

    expect(await listPlayedPaths(catalog, kitchen)).toEqual(['moved/road.mp3']);
    expect(await catalog.listChangedTracks()).toMatchObject([
      { changes: [{ detail: 'fileName', before: fileName, after: 'road.mp3' }] },
    ]);
  });

  it('plays a forgotten file again after a scan finds it in its old place', async () => {
    const catalog = await openPlaylistCatalog(kitchen);
    await saveFinishedScan(catalog, [openRoad], '2026-12-21T09:00:00.000Z');
    await catalog.forgetFile({ folderId: 'music', path: fileName });

    const savedFiles = await catalog.readSavedFiles('music');
    await saveFinishedScan(catalog, [openRoad], '2026-12-22T09:00:00.000Z');

    expect(savedFiles).toEqual([]);
    expect(await listPlayedPaths(catalog, kitchen)).toEqual([fileName]);
    expect(await catalog.listChangedTracks()).toEqual([]);
    expect(await catalog.listTracks()).toMatchObject([
      { path: fileName, addedAt: '2026-12-21T09:00:00.000Z', isMissing: false },
    ]);
  });

  it('plays a forgotten file again in its playlist and in the library after it is restored without a scan', async () => {
    const catalog = await openPlaylistCatalog(kitchen);
    await saveFinishedScan(catalog, [openRoad], '2026-12-21T09:00:00.000Z');
    await catalog.forgetFile({ folderId: 'music', path: fileName });

    await catalog.restoreFile({ folderId: 'music', path: fileName });

    expect(await catalog.listTracks()).toMatchObject([{ path: fileName, isMissing: false }]);
    expect(await listPlayedPaths(catalog, kitchen)).toEqual([fileName]);
  });

  it('takes a forgotten file out of the library after a finished scan does not find it', async () => {
    const catalog = await openPlaylistCatalog(kitchen);
    await saveFinishedScan(catalog, [openRoad, liveOpenRoad], '2026-12-21T09:00:00.000Z');
    await catalog.forgetFile({ folderId: 'music', path: fileName });

    await saveFinishedScan(catalog, [liveOpenRoad], '2026-12-22T09:00:00.000Z');

    const tracks = await catalog.listTracks();
    expect(tracks.map(track => track.path)).toEqual(['live.mp3']);
    expect(await listPlayedPaths(catalog, kitchen)).toEqual([]);
  });

  it('keeps the list of the last scan when a file is forgotten', async () => {
    const catalog = await openPlaylistCatalog(kitchen);
    const renamed = { ...openRoad, path: 'road.mp3' };
    await saveFinishedScan(catalog, [openRoad], '2026-12-21T09:00:00.000Z');
    await saveFinishedScan(catalog, [renamed], '2026-12-22T09:00:00.000Z');

    await catalog.forgetFile({ folderId: 'music', path: 'road.mp3' });

    expect(await catalog.listChangedTracks()).toMatchObject([
      { changes: [{ detail: 'fileName', before: fileName, after: 'road.mp3' }] },
    ]);
  });

  it('follows a renamed and retitled file when the scan that first read the new file stopped early', async () => {
    const catalog = await openPlaylistCatalog(kitchen);
    const renamed = { ...openRoad, path: 'road.mp3' };
    await saveFinishedScan(catalog, [openRoad], '2026-12-21T09:00:00.000Z');

    await catalog.startFolderScan('music');
    await saveTracks(catalog, [renamed], '2026-12-22T09:00:00.000Z');
    await catalog.matchPlaylistTracks();
    const afterStop = await listPlayedPaths(catalog, kitchen);
    await saveFinishedScan(catalog, [renamed], '2026-12-23T09:00:00.000Z');
    const retitled = { ...renamed, title: 'Long Road' };
    await saveFinishedScan(catalog, [retitled], '2026-12-24T09:00:00.000Z');

    expect(afterStop).toEqual([fileName]);
    expect(await listPlayedPaths(catalog, kitchen)).toEqual(['road.mp3']);
  });

  it('follows a file that gets another title after each of two scans, when the first one stopped early', async () => {
    const catalog = await openPlaylistCatalog(kitchen);
    await saveFinishedScan(catalog, [openRoad], '2026-12-21T09:00:00.000Z');
    const longRoad = { ...openRoad, title: 'Long Road' };
    const lastRoad = { ...openRoad, title: 'Last Road' };

    await catalog.startFolderScan('music');
    await saveTracks(catalog, [longRoad], '2026-12-22T09:00:00.000Z');
    await catalog.matchPlaylistTracks();
    await saveFinishedScan(catalog, [lastRoad], '2026-12-23T09:00:00.000Z');

    expect(await listPlayedPaths(catalog, kitchen)).toEqual([fileName]);
    expect(await catalog.listChangedTracks()).toMatchObject([
      { changes: [{ detail: 'title', before: 'Long Road', after: 'Last Road' }] },
    ]);
  });
});
