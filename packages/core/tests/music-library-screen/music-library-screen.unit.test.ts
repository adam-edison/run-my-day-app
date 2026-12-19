import { describe, expect, it } from 'vitest';

import {
  FakeMusicFolderAccess,
  MemoryMusicCatalog,
} from '../_fixtures/music-library-screen/fake-music-library';
import { startScreen, waitUntilReady } from '../_fixtures/music-library-screen/music-library-actor';

describe('music library screen', () => {
  it('refuses a 21st music folder without opening the folder picker', async () => {
    const catalog = new MemoryMusicCatalog();
    catalog.folders = Array.from({ length: 20 }, (_, index) => ({
      id: `folder-${index}`,
      name: `Folder ${index}`,
    }));
    const folderAccess = new FakeMusicFolderAccess();
    const actor = await startScreen(catalog, folderAccess);

    actor.send({ type: 'addRequested' });

    expect(actor.getSnapshot().context.notice).toEqual({ type: 'folderLimit' });
    expect(folderAccess.pickCount).toBe(0);
    expect(catalog.folders).toHaveLength(20);
  });

  it('adds a picked folder "Workout" to the list', async () => {
    const catalog = new MemoryMusicCatalog();
    const folderAccess = new FakeMusicFolderAccess();
    folderAccess.nextPick = { type: 'picked', folder: { id: 'workout', name: 'Workout' } };
    const actor = await startScreen(catalog, folderAccess);

    actor.send({ type: 'addRequested' });
    const context = await waitUntilReady(actor);

    expect(context.summary.folders).toEqual([{ id: 'workout', name: 'Workout' }]);
  });

  it('keeps the list unchanged and says so when the picked folder is already in the list', async () => {
    const catalog = new MemoryMusicCatalog();
    catalog.folders = [{ id: 'workout', name: 'Workout' }];
    const folderAccess = new FakeMusicFolderAccess();
    folderAccess.nextPick = { type: 'alreadyAdded' };
    const actor = await startScreen(catalog, folderAccess);

    actor.send({ type: 'addRequested' });
    const context = await waitUntilReady(actor);

    expect(context.notice).toEqual({ type: 'alreadyAdded' });
    expect(catalog.folders).toEqual([{ id: 'workout', name: 'Workout' }]);
  });

  it('scans 2 tagged files and 1 untagged file, skips a text file, and counts 3 tracks', async () => {
    const catalog = new MemoryMusicCatalog();
    catalog.folders = [{ id: 'workout', name: 'Workout' }];
    const folderAccess = new FakeMusicFolderAccess();
    folderAccess.setFolder('workout', [
      { path: 'Eye of the Tiger.mp3', tags: { title: 'Eye of the Tiger', artist: 'Survivor' } },
      { path: 'Rock/Thunderstruck.flac', tags: { title: 'Thunderstruck', bpm: 134 } },
      { path: 'no-tags.mp3', tags: {} },
      { path: 'notes.txt', tags: {} },
    ]);
    const actor = await startScreen(catalog, folderAccess);

    actor.send({ type: 'scanRequested' });
    const context = await waitUntilReady(actor);

    expect(context.summary.trackCount).toBe(3);
    expect(catalog.tracks.map(track => [track.path, track.title])).toEqual([
      ['Eye of the Tiger.mp3', 'Eye of the Tiger'],
      ['Rock/Thunderstruck.flac', 'Thunderstruck'],
      ['no-tags.mp3', null],
    ]);
  });

  it('counts each file read during a scan, from 0 / 2 files to 2 / 2 files', async () => {
    const catalog = new MemoryMusicCatalog();
    catalog.folders = [{ id: 'workout', name: 'Workout' }];
    const folderAccess = new FakeMusicFolderAccess();
    folderAccess.setFolder('workout', [
      { path: 'one.mp3', tags: {} },
      { path: 'two.mp3', tags: {} },
    ]);
    const actor = await startScreen(catalog, folderAccess);
    const progress: unknown[] = [];
    actor.subscribe(snapshot => {
      const last = progress.at(-1);

      if (snapshot.context.progress !== null && snapshot.context.progress !== last) {
        progress.push(snapshot.context.progress);
      }
    });

    actor.send({ type: 'scanRequested' });
    const context = await waitUntilReady(actor);

    expect(progress).toEqual([
      { readCount: 0, fileCount: 2 },
      { readCount: 1, fileCount: 2 },
      { readCount: 2, fileCount: 2 },
    ]);
    expect(context.progress).toBeNull();
  });

  it('adds a truncated file whose tags cannot be read, with every tag blank', async () => {
    const catalog = new MemoryMusicCatalog();
    catalog.folders = [{ id: 'workout', name: 'Workout' }];
    const folderAccess = new FakeMusicFolderAccess();
    folderAccess.setFolder('workout', [{ path: 'truncated.mp3', tags: 'unreadable' }]);
    const actor = await startScreen(catalog, folderAccess);

    actor.send({ type: 'scanRequested' });
    await waitUntilReady(actor);

    expect(catalog.tracks.map(track => [track.path, track.title, track.artist])).toEqual([
      ['truncated.mp3', null, null],
    ]);
  });

  it("replaces a folder's tracks on a rescan: a new file joins and a deleted file leaves", async () => {
    const catalog = new MemoryMusicCatalog();
    catalog.folders = [{ id: 'workout', name: 'Workout' }];
    const folderAccess = new FakeMusicFolderAccess();
    folderAccess.setFolder('workout', [{ path: 'old.mp3', tags: {} }]);
    const actor = await startScreen(catalog, folderAccess);
    actor.send({ type: 'scanRequested' });
    await waitUntilReady(actor);
    folderAccess.setFolder('workout', [{ path: 'new.mp3', tags: {} }]);

    actor.send({ type: 'scanRequested' });
    await waitUntilReady(actor);

    expect(catalog.tracks.map(track => track.path)).toEqual(['new.mp3']);
  });

  it('stops a scan when access to "Workout" is refused, and leaves the catalog unchanged', async () => {
    const catalog = new MemoryMusicCatalog();
    catalog.folders = [
      { id: 'workout', name: 'Workout' },
      { id: 'calm', name: 'Calm' },
    ];
    catalog.tracks = [{ ...emptyTrack, folderId: 'calm', path: 'kept.mp3' }];
    const folderAccess = new FakeMusicFolderAccess();
    folderAccess.setFolder('workout', 'refused');
    folderAccess.setFolder('calm', [{ path: 'new.mp3', tags: {} }]);
    const actor = await startScreen(catalog, folderAccess);

    actor.send({ type: 'scanRequested' });
    const context = await waitUntilReady(actor);

    expect(context.notice).toEqual({ type: 'accessRefused', folderName: 'Workout' });
    expect(catalog.tracks.map(track => track.path)).toEqual(['kept.mp3']);
  });

  it('marks a deleted folder as missing, removes its tracks, and scans the other folders', async () => {
    const catalog = new MemoryMusicCatalog();
    catalog.folders = [
      { id: 'workout', name: 'Workout' },
      { id: 'calm', name: 'Calm' },
    ];
    catalog.tracks = [{ ...emptyTrack, folderId: 'workout', path: 'gone.mp3' }];
    const folderAccess = new FakeMusicFolderAccess();
    folderAccess.setFolder('calm', [{ path: 'calm.mp3', tags: {} }]);
    const actor = await startScreen(catalog, folderAccess);

    actor.send({ type: 'scanRequested' });
    const context = await waitUntilReady(actor);

    expect(context.missingFolderIds).toEqual(['workout']);
    expect(context.summary.folders).toHaveLength(2);
    expect(catalog.tracks.map(track => track.path)).toEqual(['calm.mp3']);
  });

  it('removes a folder and its tracks at once, without a scan', async () => {
    const catalog = new MemoryMusicCatalog();
    catalog.folders = [{ id: 'workout', name: 'Workout' }];
    catalog.tracks = [{ ...emptyTrack, folderId: 'workout', path: 'song.mp3' }];
    const folderAccess = new FakeMusicFolderAccess();
    const actor = await startScreen(catalog, folderAccess);

    actor.send({ type: 'removeRequested', folderId: 'workout' });
    const context = await waitUntilReady(actor);

    expect(context.summary).toEqual({ folders: [], trackCount: 0 });
    expect(folderAccess.forgottenIds).toEqual(['workout']);
  });
});

const emptyTrack = {
  folderId: '',
  path: '',
  title: null,
  artist: null,
  album: null,
  genre: null,
  year: null,
  bpm: null,
  key: null,
  language: null,
  mood: null,
  lengthInSeconds: null,
};
