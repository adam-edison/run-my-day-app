import { sql } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';

import {
  createDeviceDatabase,
  migrateDeviceDatabase,
  openDeviceDatabase,
} from '../../_fixtures/device-data/device-database';
import { openDeviceMusic } from '../../_fixtures/device-data/device-music';
import { saveFinishedScan, saveTracks } from '../../_fixtures/music-library/saved-tracks';
import { toScannedTrack } from '../../_fixtures/music-library/scanned-track';
import { toTestPlaylist, toTestTrack } from '../../_fixtures/playlist/device-playlist';

describe('the files that a device plays for its playlist tracks', () => {
  it('still lists a renamed file after the app opens again, and waits to send no change', async () => {
    const database = await openDeviceDatabase();
    const { catalog, outbox, savePlaylists } = await openDeviceMusic(database);
    const track = toTestTrack('Open Road');
    savePlaylists([toTestPlaylist('Kitchen', [track])]);
    const { title, artist, album, lengthInSeconds } = track;
    const renamed = {
      ...toScannedTrack('music', 'Road/02 - Open Road.mp3'),
      ...{ title, artist, album, lengthInSeconds },
    };
    await catalog.addFolder({ id: 'music', name: 'Music' });

    await saveFinishedScan(catalog, [renamed], '2026-12-21T09:00:00.000Z');
    const reopened = await openDeviceMusic(database);

    expect(await reopened.catalog.listChangedTracks()).toMatchObject([
      {
        title: 'Open Road',
        playlistNames: ['Kitchen'],
        changes: [{ detail: 'fileName', before: 'open-road.mp3', after: '02 - Open Road.mp3' }],
      },
    ]);
    expect(outbox.readQueuedEntries()).toEqual([]);
  });

  it('empties the list after a second scan, also when the folder cannot be opened', async () => {
    const { catalog, savePlaylists } = await openDeviceMusic(await openDeviceDatabase());
    const { fileName: _fileName, ...tags } = toTestTrack('Open Road');
    savePlaylists([toTestPlaylist('Kitchen', [toTestTrack('Open Road')])]);
    const tracks = [{ ...toScannedTrack('music', 'other.mp3'), ...tags }];
    await catalog.addFolder({ id: 'music', name: 'Music' });
    await saveFinishedScan(catalog, tracks, '2026-12-21T09:00:00.000Z');
    const afterFirstScan = await catalog.listChangedTracks();

    await catalog.finishScan([{ type: 'notOpened', folderId: 'music', problem: 'noAccess' }]);
    await catalog.matchPlaylistTracks();

    expect(afterFirstScan.map(changed => changed.title)).toEqual(['Open Road']);
    expect(await catalog.listChangedTracks()).toEqual([]);
  });

  it('matches a playlist track to a file that a stopped scan has saved', async () => {
    const { fileName: _fileName, ...tags } = toTestTrack('Open Road');
    const { catalog, savePlaylists } = await openDeviceMusic(await openDeviceDatabase());
    savePlaylists([toTestPlaylist('Kitchen', [toTestTrack('Open Road')])]);
    const live = { ...toScannedTrack('music', 'live.mp3'), ...tags };
    await catalog.addFolder({ id: 'music', name: 'Music' });

    await catalog.startFolderScan('music');
    await saveTracks(catalog, [live], '2026-12-21T09:00:00.000Z');
    await catalog.matchPlaylistTracks();

    const changedTracks = await catalog.listChangedTracks();
    expect(changedTracks.map(changed => changed.title)).toEqual(['Open Road']);
  });

  it('lists the renamed file of a track in an archived playlist', async () => {
    const { catalog, savePlaylists } = await openDeviceMusic(await openDeviceDatabase());
    const track = toTestTrack('Open Road');
    savePlaylists([{ ...toTestPlaylist('Old mix', [track]), isArchived: true }]);
    const { title, artist, album, lengthInSeconds } = track;
    const tags = { title, artist, album, lengthInSeconds };
    const tracks = [{ ...toScannedTrack('music', 'new-name.mp3'), ...tags }];
    await catalog.addFolder({ id: 'music', name: 'Music' });

    await saveFinishedScan(catalog, tracks, '2026-12-21T09:00:00.000Z');

    const changedTracks = await catalog.listChangedTracks();
    expect(changedTracks.map(changed => changed.playlistNames)).toEqual([['Old mix']]);
  });

  it('lists each of 1,201 changed tracks once', async () => {
    const { catalog, savePlaylists } = await openDeviceMusic(await openDeviceDatabase());
    const titles = Array.from({ length: 1201 }, (_, index) => `Song ${1000 + index}`);
    const tracks = titles.map(title => toTestTrack(title));
    savePlaylists([toTestPlaylist('Everything', tracks)]);
    const files = tracks.map(({ fileName, ...tags }) => ({
      ...toScannedTrack('music', `new-${fileName}`),
      ...tags,
    }));
    await catalog.addFolder({ id: 'music', name: 'Music' });

    await saveFinishedScan(catalog, files, '2026-12-21T09:00:00.000Z');

    const changedTracks = await catalog.listChangedTracks();
    expect(changedTracks.map(changed => changed.title)).toEqual(titles);
  });

  it('reads one playlist at a time, because one read returns at most 1 MB in a browser', async () => {
    const playlistReads: number[] = [];
    const database = await openDeviceDatabase((statement, rowCount) => {
      if (
        statement.startsWith('select') &&
        statement.includes('"position", "playlist" from "playlist"')
      ) {
        playlistReads.push(rowCount);
      }
    });
    const { catalog, savePlaylists } = await openDeviceMusic(database);
    savePlaylists([toTestPlaylist('Focus', []), toTestPlaylist('Kitchen', [])]);
    playlistReads.length = 0;

    await catalog.finishScan([]);
    await catalog.matchPlaylistTracks();

    expect(playlistReads).toEqual([1, 1]);
  });

  it('plays the file with its new title after the file was away, also after the app opens again', async () => {
    const database = await openDeviceDatabase();
    const { catalog, savePlaylists } = await openDeviceMusic(database);
    const { fileName, ...tags } = toTestTrack('Open Road');
    savePlaylists([toTestPlaylist('Kitchen', [toTestTrack('Open Road')])]);
    const first = { ...toScannedTrack('music', fileName), ...tags };
    const other = { ...toScannedTrack('music', 'tide.mp3'), ...tags, title: 'Tide' };
    const retitled = { ...first, title: 'Long Road' };
    await catalog.addFolder({ id: 'music', name: 'Music' });

    await saveFinishedScan(catalog, [first, other], '2026-12-21T09:00:00.000Z');
    await saveFinishedScan(catalog, [other], '2026-12-22T09:00:00.000Z');
    await saveFinishedScan(catalog, [first, other], '2026-12-23T09:00:00.000Z');
    await saveFinishedScan(catalog, [retitled, other], '2026-12-24T09:00:00.000Z');
    const reopened = await openDeviceMusic(database);

    const savedFiles = await reopened.catalog.listTrackFiles();
    expect(savedFiles.map(file => file.details.title)).toEqual(['Long Road']);
    expect(await reopened.catalog.listChangedTracks()).toMatchObject([
      { changes: [{ detail: 'title', before: 'Open Road', after: 'Long Road' }] },
    ]);
  });

  it('keeps the saved file while the device has no copy of the playlists', async () => {
    const database = await openDeviceDatabase();
    const { catalog, savePlaylists } = await openDeviceMusic(database);
    const kitchen = toTestPlaylist('Kitchen', [toTestTrack('Open Road')]);
    savePlaylists([kitchen]);
    const { fileName: _fileName, ...tags } = toTestTrack('Open Road');
    const only = { ...toScannedTrack('music', 'only.mp3'), ...tags };
    await catalog.addFolder({ id: 'music', name: 'Music' });
    await saveFinishedScan(catalog, [only], '2026-12-21T09:00:00.000Z');
    database.run(sql`delete from device_load`);
    database.run(sql`delete from playlist`);
    await saveFinishedScan(catalog, [only], '2026-12-22T09:00:00.000Z');

    savePlaylists([kitchen]);
    await saveFinishedScan(catalog, [only], '2026-12-23T09:00:00.000Z');

    expect(await catalog.listChangedTracks()).toEqual([]);
  });

  it('keeps the music and the playlists of an older device database', async () => {
    const migrationCountBeforeTrackFiles = 12;
    const database = createDeviceDatabase();
    await migrateDeviceDatabase(database, migrationCountBeforeTrackFiles);
    const kitchen = toTestPlaylist('Kitchen', [toTestTrack('Open Road')]);
    database.run(sql`
      insert into playlist (id, position, playlist)
      values (${kitchen.id}, 0, ${JSON.stringify(kitchen)})
    `);
    database.run(
      sql`insert into music_folders (id, name, added_order) values ('music', 'Music', 1)`
    );
    database.run(sql`
      insert into catalog_tracks (folder_id, path, added_at, length_in_seconds)
      values ('music', 'a.mp3', '2026-12-01T08:00:00.000Z', 200)
    `);

    await migrateDeviceDatabase(database);

    const { catalog } = await openDeviceMusic(database);
    const tracks = await catalog.listTracks();
    const playlists = database.all(sql`select id from playlist`);
    expect(tracks.map(track => track.path)).toEqual(['a.mp3']);
    expect(playlists).toHaveLength(1);
    expect(await catalog.listChangedTracks()).toEqual([]);
  });
});
