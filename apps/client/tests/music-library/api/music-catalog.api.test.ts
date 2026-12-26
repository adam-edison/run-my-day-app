import { sql } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';

import { MusicCatalogClient } from '../../../src/music-library/api/music-catalog.client';
import { catalogTracks } from '../../../src/music-library/music-library.schema';
import {
  createDeviceDatabase,
  migrateDeviceDatabase,
  openDeviceDatabase,
} from '../../_fixtures/device-data/device-database';
import { createOpenDeviceData } from '../../_fixtures/device-data/open-device-data';
import { toScannedTrack } from '../../_fixtures/music-library/scanned-track';

describe('music catalog on SQLite', () => {
  it('keeps the added date of a known file, updates its title, and drops a deleted file', async () => {
    const database = await openDeviceDatabase();
    const catalog = new MusicCatalogClient({ deviceData: createOpenDeviceData(database) });
    const kept = toScannedTrack('music', 'kept.mp3');
    const deleted = toScannedTrack('music', 'deleted.mp3');
    await catalog.addFolder({ id: 'music', name: 'Music' });
    await catalog.saveScan(
      [{ type: 'read', folderId: 'music', tracks: [kept, deleted], unaddedFiles: [] }],
      '2026-12-01T08:00:00.000Z'
    );

    await catalog.saveScan(
      [
        {
          type: 'read',
          folderId: 'music',
          tracks: [{ ...kept, title: 'New title' }, toScannedTrack('music', 'new.mp3')],
          unaddedFiles: [],
        },
      ],
      '2026-12-21T09:00:00.000Z'
    );

    const rows = database.select().from(catalogTracks).orderBy(catalogTracks.path).all();
    expect(rows.map(({ path, title, addedAt }) => [path, title, addedAt])).toEqual([
      ['kept.mp3', 'New title', '2026-12-01T08:00:00.000Z'],
      ['new.mp3', null, '2026-12-21T09:00:00.000Z'],
    ]);
  });

  it('lists each of 1,201 tracks and 1,201 files not added once, and keeps their added dates after a second scan', async () => {
    const database = await openDeviceDatabase();
    const catalog = new MusicCatalogClient({ deviceData: createOpenDeviceData(database) });
    const paths = Array.from({ length: 1201 }, (_, index) => `${1000 + index}.mp3`);
    const result = {
      type: 'read' as const,
      folderId: 'music',
      tracks: paths.map(path => toScannedTrack('music', path)),
      unaddedFiles: paths.map(path => ({
        folderId: 'music',
        path: `live ${path}`,
        reason: 'noLength' as const,
      })),
    };
    await catalog.addFolder({ id: 'music', name: 'Music' });
    await catalog.saveScan([result], '2026-12-01T08:00:00.000Z');

    await catalog.saveScan([result], '2026-12-21T09:00:00.000Z');

    const tracks = await catalog.listTracks();
    const { trackCount, unaddedFiles } = await catalog.readSummary();
    expect(tracks.map(track => track.path)).toEqual(paths);
    expect(new Set(tracks.map(track => track.addedAt))).toEqual(
      new Set(['2026-12-01T08:00:00.000Z'])
    );
    expect(trackCount).toBe(1201);
    expect(unaddedFiles.map(file => file.path)).toEqual(paths.map(path => `live ${path}`));
  });

  it('keeps the tracks of a folder that is not found, and clears its mark after the next scan', async () => {
    const database = await openDeviceDatabase();
    const catalog = new MusicCatalogClient({ deviceData: createOpenDeviceData(database) });
    const tracks = [toScannedTrack('card', 'song.mp3')];
    const readResult = { type: 'read' as const, folderId: 'card', tracks, unaddedFiles: [] };
    await catalog.addFolder({ id: 'card', name: 'Card' });
    await catalog.saveScan([readResult], '2026-12-01T08:00:00.000Z');

    await catalog.saveScan(
      [{ type: 'notOpened', folderId: 'card', problem: 'notFound' }],
      '2026-12-02T08:00:00.000Z'
    );
    const missing = await catalog.readSummary();
    await catalog.saveScan([readResult], '2026-12-03T08:00:00.000Z');
    const found = await catalog.readSummary();

    expect([missing.folders[0]?.problem, missing.trackCount]).toEqual(['notFound', 1]);
    expect([found.folders[0]?.problem, found.trackCount]).toEqual([null, 1]);
  });

  it('removes the tracks and the files not added of a removed folder, and keeps the other folder', async () => {
    const database = await openDeviceDatabase();
    const catalog = new MusicCatalogClient({ deviceData: createOpenDeviceData(database) });
    await catalog.addFolder({ id: 'music', name: 'Music' });
    await catalog.addFolder({ id: 'calm', name: 'Calm' });
    await catalog.saveScan(
      ['music', 'calm'].map(folderId => ({
        type: 'read',
        folderId,
        tracks: [toScannedTrack(folderId, 'song.mp3')],
        unaddedFiles: [{ folderId, path: 'live.mp3', reason: 'noLength' }],
      })),
      '2026-12-01T08:00:00.000Z'
    );

    await catalog.removeFolder('music');

    expect(await catalog.readSummary()).toEqual({
      folders: [{ id: 'calm', name: 'Calm', problem: null }],
      trackCount: 1,
      unaddedFiles: [{ folderId: 'calm', path: 'live.mp3', reason: 'noLength' }],
    });
  });

  it('lists the title, the artist, and the added date of a scanned track', async () => {
    const database = await openDeviceDatabase();
    const catalog = new MusicCatalogClient({ deviceData: createOpenDeviceData(database) });
    const track = {
      ...toScannedTrack('music', 'song.mp3'),
      title: 'Burning Heart',
      artist: 'Survivor',
    };
    await catalog.addFolder({ id: 'music', name: 'Music' });
    await catalog.saveScan(
      [{ type: 'read', folderId: 'music', tracks: [track], unaddedFiles: [] }],
      '2026-12-01T08:00:00.000Z'
    );

    expect(await catalog.listTracks()).toEqual([{ ...track, addedAt: '2026-12-01T08:00:00.000Z' }]);
  });

  it('lists the genres "Rock" and "Folk, World" of a scanned track as two genres', async () => {
    const database = await openDeviceDatabase();
    const catalog = new MusicCatalogClient({ deviceData: createOpenDeviceData(database) });
    const track = { ...toScannedTrack('music', 'song.mp3'), genres: ['Rock', 'Folk, World'] };
    await catalog.addFolder({ id: 'music', name: 'Music' });

    await catalog.saveScan(
      [{ type: 'read', folderId: 'music', tracks: [track], unaddedFiles: [] }],
      '2026-12-01T08:00:00.000Z'
    );

    const tracks = await catalog.listTracks();
    expect(tracks.map(({ genres }) => genres)).toEqual([['Rock', 'Folk, World']]);
  });

  it('keeps the joined genre "Rock, Pop" of an older catalog as one genre until the next scan', async () => {
    const migrationCountBeforeGenreLists = 6;
    const database = createDeviceDatabase();
    await migrateDeviceDatabase(database, migrationCountBeforeGenreLists);
    database.run(
      sql`insert into music_folders (id, name, added_order) values ('music', 'Music', 1)`
    );
    database.run(sql`
      insert into catalog_tracks (folder_id, path, added_at, genre, length_in_seconds)
      values
        ('music', 'a.mp3', '2026-12-01T08:00:00.000Z', 'Rock, Pop', 200),
        ('music', 'b.mp3', '2026-12-01T08:00:00.000Z', null, 200)
    `);

    await migrateDeviceDatabase(database);
    const catalog = new MusicCatalogClient({ deviceData: createOpenDeviceData(database) });
    const olderTracks = await catalog.listTracks();
    const scanned = { ...toScannedTrack('music', 'a.mp3'), genres: ['Rock', 'Pop'] };
    await catalog.saveScan(
      [{ type: 'read', folderId: 'music', tracks: [scanned], unaddedFiles: [] }],
      '2026-12-21T09:00:00.000Z'
    );
    const scannedTracks = await catalog.listTracks();

    expect(olderTracks.map(({ genres }) => genres)).toEqual([['Rock, Pop'], []]);
    expect(scannedTracks.map(({ genres }) => genres)).toEqual([['Rock', 'Pop']]);
  });

  it('saves 1,234 tracks from one scan', async () => {
    const database = await openDeviceDatabase();
    const catalog = new MusicCatalogClient({ deviceData: createOpenDeviceData(database) });
    const tracks = Array.from({ length: 1234 }, (_, index) =>
      toScannedTrack('music', `song-${index}.mp3`)
    );
    await catalog.addFolder({ id: 'music', name: 'Music' });

    await catalog.saveScan(
      [{ type: 'read', folderId: 'music', tracks, unaddedFiles: [] }],
      '2026-12-01T08:00:00.000Z'
    );

    expect((await catalog.readSummary()).trackCount).toBe(1234);
  });
});
