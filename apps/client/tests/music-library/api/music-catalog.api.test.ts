import { describe, expect, it } from 'vitest';

import { MusicCatalogClient } from '../../../src/music-library/api/music-catalog.client';
import { catalogTracks } from '../../../src/music-library/music-library.schema';
import { openDeviceDatabase } from '../../_fixtures/device-data/device-database';
import { createOpenDeviceData } from '../../_fixtures/device-data/open-device-data';
import { saveTracks } from '../../_fixtures/music-library/saved-tracks';
import { toScannedTrack } from '../../_fixtures/music-library/scanned-track';

describe('music catalog on SQLite', () => {
  it('keeps the added date of a known file, updates its title, and drops a deleted file', async () => {
    const database = await openDeviceDatabase();
    const catalog = new MusicCatalogClient({ deviceData: createOpenDeviceData(database) });
    const kept = toScannedTrack('music', 'kept.mp3');
    const deleted = toScannedTrack('music', 'deleted.mp3');
    await catalog.addFolder({ id: 'music', name: 'Music' });
    await saveTracks(catalog, [kept, deleted], '2026-12-01T08:00:00.000Z');

    const newTracks = [{ ...kept, title: 'New title' }, toScannedTrack('music', 'new.mp3')];
    await saveTracks(catalog, newTracks, '2026-12-21T09:00:00.000Z');
    await catalog.finishScan([
      {
        type: 'read',
        folderId: 'music',
        paths: ['kept.mp3', 'new.mp3'],
      },
    ]);

    const rows = database.select().from(catalogTracks).orderBy(catalogTracks.path).all();
    expect(rows.map(({ path, title, addedAt }) => [path, title, addedAt])).toEqual([
      ['kept.mp3', 'New title', '2026-12-01T08:00:00.000Z'],
      ['new.mp3', null, '2026-12-21T09:00:00.000Z'],
    ]);
  });

  it('lists each of 1,201 tracks and 1,201 files not added once, and removes all but the first of each', async () => {
    const database = await openDeviceDatabase();
    const catalog = new MusicCatalogClient({ deviceData: createOpenDeviceData(database) });
    const paths = Array.from({ length: 1201 }, (_, index) => `${1000 + index}.mp3`);
    const tracks = paths.map(path => toScannedTrack('music', path));
    await catalog.addFolder({ id: 'music', name: 'Music' });
    await saveTracks(catalog, tracks, '2026-12-01T08:00:00.000Z');
    for (const path of paths) {
      const file = { folderId: 'music', path: `live ${path}`, reason: 'noLength' as const };
      const result = { scannedFile: { type: 'unadded' as const, file }, version: null };
      await catalog.saveFile(result, '2026-12-01T08:00:00.000Z');
    }

    const listedTracks = await catalog.listTracks();
    const { trackCount, unaddedFiles } = await catalog.readSummary();
    const keptPaths = ['1000.mp3', 'live 1000.mp3'];
    await catalog.finishScan([{ type: 'read', folderId: 'music', paths: keptPaths }]);
    const kept = await catalog.readSummary();

    expect(listedTracks.map(track => track.path)).toEqual(paths);
    expect(trackCount).toBe(1201);
    expect(unaddedFiles.map(file => file.path)).toEqual(paths.map(path => `live ${path}`));
    expect(kept).toMatchObject({ trackCount: 1, unaddedFiles: [{ path: 'live 1000.mp3' }] });
  });

  it('keeps the tracks of a folder that is not found, and clears its mark after the next scan', async () => {
    const database = await openDeviceDatabase();
    const catalog = new MusicCatalogClient({ deviceData: createOpenDeviceData(database) });
    const tracks = [toScannedTrack('card', 'song.mp3')];
    const readResult = { type: 'read' as const, folderId: 'card', paths: ['song.mp3'] };
    await catalog.addFolder({ id: 'card', name: 'Card' });
    await saveTracks(catalog, tracks, '2026-12-01T08:00:00.000Z');

    await catalog.finishScan([{ type: 'notOpened', folderId: 'card', problem: 'notFound' }]);
    const missing = await catalog.readSummary();
    await catalog.finishScan([readResult]);
    const found = await catalog.readSummary();

    expect([missing.folders[0]?.problem, missing.trackCount]).toEqual(['notFound', 1]);
    expect([found.folders[0]?.problem, found.trackCount]).toEqual([null, 1]);
  });

  it('removes the tracks and the files not added of a removed folder, and keeps the other folder', async () => {
    const database = await openDeviceDatabase();
    const catalog = new MusicCatalogClient({ deviceData: createOpenDeviceData(database) });
    await catalog.addFolder({ id: 'music', name: 'Music' });
    await catalog.addFolder({ id: 'calm', name: 'Calm' });
    for (const folderId of ['music', 'calm']) {
      const track = toScannedTrack(folderId, 'song.mp3');
      const file = { folderId, path: 'live.mp3', reason: 'noLength' as const };
      const version = { size: 100, modifiedAt: 1 };
      const unadded = { scannedFile: { type: 'unadded' as const, file }, version };
      await saveTracks(catalog, [track], '2026-12-01T08:00:00.000Z');
      await catalog.saveFile(unadded, '2026-12-01T08:00:00.000Z');
    }

    await catalog.removeFolder('music');

    expect(await catalog.readSummary()).toEqual({
      folders: [{ id: 'calm', name: 'Calm', problem: null }],
      trackCount: 1,
      unaddedFiles: [{ folderId: 'calm', path: 'live.mp3', reason: 'noLength' }],
    });
    expect(await catalog.readSavedFiles('music')).toEqual([]);
  });

  it('knows the newest size and change date of a file, and forgets them with a cleared library', async () => {
    const database = await openDeviceDatabase();
    const catalog = new MusicCatalogClient({ deviceData: createOpenDeviceData(database) });
    const track = toScannedTrack('music', 'song.mp3');
    const scannedFile = { type: 'track' as const, track };
    const modifiedAt = Date.parse('2026-12-20T10:30:00.123Z');
    await catalog.addFolder({ id: 'music', name: 'Music' });
    const older = { scannedFile, version: { size: 100, modifiedAt: 1 } };
    await catalog.saveFile(older, '2026-12-01T08:00:00.000Z');
    const newer = { scannedFile, version: { size: 9_000_000_000, modifiedAt } };
    await catalog.saveFile(newer, '2026-12-21T09:00:00.000Z');

    const savedFiles = await catalog.readSavedFiles('music');
    await catalog.clearTracks();

    expect(savedFiles).toEqual([
      { path: 'song.mp3', version: { size: 9_000_000_000, modifiedAt } },
    ]);
    expect(await catalog.readSavedFiles('music')).toEqual([]);
    expect(await catalog.readSummary()).toEqual({
      folders: [{ id: 'music', name: 'Music', problem: null }],
      trackCount: 0,
      unaddedFiles: [],
    });
  });

  it('moves a file from the tracks to the files not added after it loses its length, and back', async () => {
    const database = await openDeviceDatabase();
    const catalog = new MusicCatalogClient({ deviceData: createOpenDeviceData(database) });
    const track = toScannedTrack('music', 'song.mp3');
    const file = { folderId: 'music', path: 'song.mp3', reason: 'noLength' as const };
    const version = { size: 100, modifiedAt: 1 };
    await catalog.addFolder({ id: 'music', name: 'Music' });
    await saveTracks(catalog, [track], '2026-12-01T08:00:00.000Z');

    const unadded = { scannedFile: { type: 'unadded' as const, file }, version };
    await catalog.saveFile(unadded, '2026-12-02T08:00:00.000Z');
    const without = await catalog.readSummary();
    await saveTracks(catalog, [track], '2026-12-03T08:00:00.000Z');
    const back = await catalog.readSummary();

    expect(without).toMatchObject({ trackCount: 0, unaddedFiles: [file] });
    expect(back).toMatchObject({ trackCount: 1, unaddedFiles: [] });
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
    await saveTracks(catalog, [track], '2026-12-01T08:00:00.000Z');

    expect(await catalog.listTracks()).toEqual([
      { ...track, addedAt: '2026-12-01T08:00:00.000Z', isMissing: false },
    ]);
  });

  it('lists the genres "Rock" and "Folk, World" of a scanned track as two genres', async () => {
    const database = await openDeviceDatabase();
    const catalog = new MusicCatalogClient({ deviceData: createOpenDeviceData(database) });
    const track = { ...toScannedTrack('music', 'song.mp3'), genres: ['Rock', 'Folk, World'] };
    await catalog.addFolder({ id: 'music', name: 'Music' });

    await saveTracks(catalog, [track], '2026-12-01T08:00:00.000Z');

    const tracks = await catalog.listTracks();
    expect(tracks.map(({ genres }) => genres)).toEqual([['Rock', 'Folk, World']]);
  });
});
