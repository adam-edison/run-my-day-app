import { sql } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';

import { MusicCatalogClient } from '../../../src/music-library/api/music-catalog.client';
import { MusicStoreClient } from '../../../src/music-player/api/music-store.client';
import {
  createDeviceDatabase,
  migrateDeviceDatabase,
  openDeviceDatabase,
} from '../../_fixtures/device-data/device-database';
import { createOpenDeviceData } from '../../_fixtures/device-data/open-device-data';
import { toQueuedTrack } from '../../_fixtures/music-player/queued-track';
import { toTestPlaylist } from '../../_fixtures/playlist/device-playlist';

describe('the kept music on SQLite', () => {
  it('has no music before anything played', async () => {
    const deviceData = createOpenDeviceData(await openDeviceDatabase());

    await expect(new MusicStoreClient({ deviceData }).readMusic()).resolves.toEqual([]);
  });

  it('gives back the tracks, the playlist, the place, and what you heard for the next opening of the app', async () => {
    const deviceData = createOpenDeviceData(await openDeviceDatabase());
    const store = new MusicStoreClient({ deviceData });
    const source = { type: 'playlist' as const, playlistId: 'kitchen' };
    const tracks = [toQueuedTrack('Sunday Socks'), toQueuedTrack('Second Cup')];

    await store.saveTracks({ layerKey: null, source, tracks });
    const place = {
      layerKey: null,
      index: 1,
      seconds: 63.5,
      heldByRun: 'morning-run',
      isWanted: true,
    };
    await store.savePlace({ ...place, heardSeconds: 28.5, isPlayRecorded: true });

    const reopened = new MusicStoreClient({ deviceData });
    await expect(reopened.readMusic()).resolves.toEqual([
      { source, tracks, ...place, heardSeconds: 28.5, isPlayRecorded: true },
    ]);
  });

  it('replaces the music with 1,201 other tracks, and keeps their order', async () => {
    const deviceData = createOpenDeviceData(await openDeviceDatabase());
    const store = new MusicStoreClient({ deviceData });
    const source = { type: 'library' as const };
    const tracks = Array.from({ length: 1201 }, (_, index) => toQueuedTrack(`Track ${index}`));
    await store.saveTracks({ layerKey: null, source, tracks: [toQueuedTrack('Sunday Socks')] });
    const heardPart = { seconds: 90, heardSeconds: 90, isPlayRecorded: true };
    await store.savePlace({
      layerKey: null,
      index: 0,
      ...heardPart,
      heldByRun: null,
      isWanted: false,
    });

    await store.saveTracks({ layerKey: null, source, tracks });

    await expect(store.readMusic()).resolves.toEqual([
      {
        source,
        tracks,
        index: 0,
        seconds: 0,
        heardSeconds: 0,
        isPlayRecorded: false,
        layerKey: null,
        heldByRun: null,
        isWanted: false,
      },
    ]);
  });

  it('forgets the music, and a place that arrives later brings nothing back', async () => {
    const deviceData = createOpenDeviceData(await openDeviceDatabase());
    const store = new MusicStoreClient({ deviceData });
    const tracks = [toQueuedTrack('Sunday Socks')];
    await store.saveTracks({ layerKey: null, source: { type: 'library' }, tracks });

    await store.removeMusic(null);
    const heardPart = { seconds: 12, heardSeconds: 12, isPlayRecorded: false };
    await store.savePlace({
      layerKey: null,
      index: 0,
      ...heardPart,
      heldByRun: null,
      isWanted: false,
    });

    await expect(store.readMusic()).resolves.toEqual([]);
  });

  it('keeps the music of a routine beside your own music, and removes only the one that ended', async () => {
    const deviceData = createOpenDeviceData(await openDeviceDatabase());
    const store = new MusicStoreClient({ deviceData });
    const source = { type: 'library' as const };
    const own = [toQueuedTrack('Sunday Socks'), toQueuedTrack('Second Cup')];
    const routine = [toQueuedTrack('Green Hour')];
    const heardPart = { seconds: 40, heardSeconds: 40, isPlayRecorded: false };
    const ownPlace = { index: 1, ...heardPart, heldByRun: null, isWanted: true };

    await store.saveTracks({ layerKey: null, source, tracks: own });
    await store.saveTracks({ layerKey: 'morning-run', source, tracks: routine });
    await store.savePlace({ layerKey: null, ...ownPlace });
    const both = await store.readMusic();
    await store.removeMusic('morning-run');
    const left = await store.readMusic();
    await store.clearMusic();

    expect(both).toHaveLength(2);
    expect(both).toEqual(
      expect.arrayContaining([
        { layerKey: null, source, tracks: own, ...ownPlace },
        expect.objectContaining({ layerKey: 'morning-run', tracks: routine, seconds: 0 }),
      ])
    );
    expect(left).toEqual([{ layerKey: null, source, tracks: own, ...ownPlace }]);
    await expect(store.readMusic()).resolves.toEqual([]);
  });

  it('keeps the music, the playlists, and the saved files of the same song of an older device database', async () => {
    const migrationCountBeforePlays = 17;
    const database = createDeviceDatabase();
    await migrateDeviceDatabase(database, migrationCountBeforePlays);
    const track = {
      title: 'Second Cup',
      artist: 'Lumen Trio',
      album: 'Daylight',
      lengthInSeconds: 180,
      fileName: 'second-cup.mp3',
    };
    const file = { folderId: 'music', path: 'second-cup.mp3' };
    const queued = JSON.stringify({ key: 'music/second-cup.mp3', track, file });
    const kitchen = toTestPlaylist('Kitchen', [track, track, track]);
    const [renamed, retitled, replaced] = kitchen.entries.map(entry => entry.id);
    const renamedDetails = { ...track, fileName: '01 second-cup.mp3' };
    const retitledDetails = { ...track, title: 'Third Cup' };
    const replacedDetails = { ...track, title: 'Tide', fileName: 'tide.mp3' };
    database.run(sql`insert into queued_music (position, queued) values (0, ${queued})`);
    database.run(sql`
      insert into music_place (id, source, track_index, seconds)
      values (1, '{"type":"library"}', 0, 63)
    `);
    database.run(sql`
      insert into playlist (id, position, playlist)
      values (${kitchen.id}, 0, ${JSON.stringify(kitchen)})
    `);
    database.run(sql`
      insert into track_files (entry_id, details, earlier_details)
      values
        (${renamed}, ${JSON.stringify(renamedDetails)}, '[]'),
        (${retitled}, ${JSON.stringify(retitledDetails)}, '[]'),
        (${replaced}, ${JSON.stringify(replacedDetails)}, '[]')
    `);

    await migrateDeviceDatabase(database);

    const deviceData = createOpenDeviceData(database);
    const { store } = await deviceData.whenOpen();
    const trackFiles = await new MusicCatalogClient({ deviceData }).listTrackFiles();
    await expect(new MusicStoreClient({ deviceData }).readMusic()).resolves.toEqual([
      {
        source: { type: 'library' },
        tracks: [{ key: 'music/second-cup.mp3', track, playlistTrack: null, file }],
        index: 0,
        seconds: 63,
        heardSeconds: 0,
        isPlayRecorded: false,
        layerKey: null,
        heldByRun: null,
        isWanted: false,
      },
    ]);
    expect(store.readPlaylists()).toEqual([kitchen]);
    expect(store.readPlayedTracks()).toEqual([]);
    expect(trackFiles).toHaveLength(2);
    expect(trackFiles).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ entryId: renamed, knownDetails: [renamedDetails] }),
        expect.objectContaining({ entryId: retitled, knownDetails: [retitledDetails] }),
      ])
    );
  });
});
