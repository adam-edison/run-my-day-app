import { sql } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';

import { MusicCatalogClient } from '../../../src/music-library/api/music-catalog.client';
import {
  createDeviceDatabase,
  migrateDeviceDatabase,
} from '../../_fixtures/device-data/device-database';
import { createOpenDeviceData } from '../../_fixtures/device-data/open-device-data';
import { toScannedTrack } from '../../_fixtures/music-library/scanned-track';

describe('a music catalog from an older version of the app', () => {
  it('keeps the joined genre "Rock, Pop" of an older catalog as one genre until the next scan', async () => {
    const migrationCountBeforeGenreLists = 7;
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

  it('leaves the album details of an older catalog blank until the next scan, which keeps the added date', async () => {
    const migrationCountBeforeAlbumDetails = 10;
    const database = createDeviceDatabase();
    await migrateDeviceDatabase(database, migrationCountBeforeAlbumDetails);
    database.run(
      sql`insert into music_folders (id, name, added_order) values ('music', 'Music', 1)`
    );
    database.run(sql`
      insert into catalog_tracks (folder_id, path, added_at, album, length_in_seconds)
      values ('music', 'a.mp3', '2026-12-01T08:00:00.000Z', 'Winter Mix', 200)
    `);

    await migrateDeviceDatabase(database);
    const catalog = new MusicCatalogClient({ deviceData: createOpenDeviceData(database) });
    const olderTracks = await catalog.listTracks();
    const scanned = {
      ...toScannedTrack('music', 'a.mp3'),
      album: 'Winter Mix',
      albumArtist: 'Various Artists',
      discNumber: 2,
      trackNumber: 3,
    };
    await catalog.saveScan(
      [{ type: 'read', folderId: 'music', tracks: [scanned], unaddedFiles: [] }],
      '2026-12-21T09:00:00.000Z'
    );

    expect(olderTracks).toMatchObject([
      { album: 'Winter Mix', albumArtist: null, discNumber: null, trackNumber: null },
    ]);
    expect(await catalog.listTracks()).toEqual([
      { ...scanned, addedAt: '2026-12-01T08:00:00.000Z' },
    ]);
  });
});
