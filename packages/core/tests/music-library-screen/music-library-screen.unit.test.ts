import { describe, expect, it, vi } from 'vitest';

import {
  FakeMusicFolderAccess,
  holdTagsRead,
  MemoryMusicCatalog,
} from '../_fixtures/music-library-screen/fake-music-library';
import {
  scan,
  startScreen,
  waitUntilReady,
} from '../_fixtures/music-library-screen/music-library-actor';

describe('music folders', () => {
  it('refuses a 21st music folder without opening the folder picker', async () => {
    const names = Array.from({ length: 20 }, (_, index) => `Folder ${index + 1}`);
    const catalog = new MemoryMusicCatalog(names);
    const folderAccess = new FakeMusicFolderAccess();
    const actor = await startScreen(catalog, folderAccess);

    actor.send({ type: 'addRequested' });

    expect(actor.getSnapshot().context.notice).toEqual({ type: 'folderLimit' });
    expect(folderAccess.pickCount).toBe(0);
    expect(catalog.folders).toHaveLength(20);
  });

  it('adds a picked folder "Workout" to the list', async () => {
    const folderAccess = new FakeMusicFolderAccess();
    folderAccess.nextPick = { type: 'picked', folder: { id: 'workout', name: 'Workout' } };
    const actor = await startScreen(new MemoryMusicCatalog(), folderAccess);

    actor.send({ type: 'addRequested' });
    const context = await waitUntilReady(actor);

    expect(context.summary.folders).toEqual([{ id: 'workout', name: 'Workout', problem: null }]);
  });

  it('keeps the list unchanged and says why when the picked folder is inside "Music"', async () => {
    const catalog = new MemoryMusicCatalog(['Music']);
    const folderAccess = new FakeMusicFolderAccess();
    folderAccess.nextPick = { type: 'insideListed', folderName: 'Music' };
    const actor = await startScreen(catalog, folderAccess);

    actor.send({ type: 'addRequested' });
    const context = await waitUntilReady(actor);

    expect(context.notice).toEqual({ type: 'insideListed', folderName: 'Music' });
    expect(catalog.folders.map(folder => folder.name)).toEqual(['Music']);
  });

  it('forgets the picked folder and says the change failed when the catalog cannot save it', async () => {
    const catalog = new MemoryMusicCatalog();
    vi.spyOn(catalog, 'addFolder').mockRejectedValue(new Error('The disk is full'));
    const folderAccess = new FakeMusicFolderAccess();
    folderAccess.nextPick = { type: 'picked', folder: { id: 'workout', name: 'Workout' } };
    const actor = await startScreen(catalog, folderAccess);

    actor.send({ type: 'addRequested' });
    const context = await waitUntilReady(actor);

    expect(context.notice).toEqual({ type: 'changeFailed' });
    expect(context.summary.folders).toEqual([]);
    expect(folderAccess.forgottenIds).toEqual(['workout']);
  });

  it('removes a folder with its tracks and its files not added at once, without a scan', async () => {
    const catalog = new MemoryMusicCatalog(['Workout']);
    const folderAccess = new FakeMusicFolderAccess();
    folderAccess.setFolder('Workout', {
      'song.mp3': { type: 'read', tags: { lengthInSeconds: 200 } },
      'broken.mp3': { type: 'unreadable' },
    });
    const actor = await startScreen(catalog, folderAccess);
    await scan(actor);

    actor.send({ type: 'removeRequested', folderId: 'Workout' });
    const context = await waitUntilReady(actor);

    expect(context.summary).toEqual({ folders: [], trackCount: 0, unaddedFiles: [] });
    expect(folderAccess.forgottenIds).toEqual(['Workout']);
  });
});

describe('scan of music folders', () => {
  it('adds 2 files with a length, lists 2 files not added, and skips a text file', async () => {
    const catalog = new MemoryMusicCatalog(['Workout']);
    const folderAccess = new FakeMusicFolderAccess();
    folderAccess.setFolder('Workout', {
      'Eye of the Tiger.mp3': {
        type: 'read',
        tags: { title: 'Eye of the Tiger', lengthInSeconds: 245 },
      },
      'Rock/no-title.flac': { type: 'read', tags: { lengthInSeconds: 292 } },
      'no-length.mp3': { type: 'read', tags: { title: 'Intervals' } },
      'broken.m4a': { type: 'unreadable' },
      'notes.txt': { type: 'unreadable' },
    });
    const actor = await startScreen(catalog, folderAccess);

    const { summary } = await scan(actor);

    expect(catalog.tracks.map(track => [track.path, track.title])).toEqual([
      ['Eye of the Tiger.mp3', 'Eye of the Tiger'],
      ['Rock/no-title.flac', null],
    ]);
    expect(summary.trackCount).toBe(2);
    expect(summary.unaddedFiles).toEqual([
      { folderId: 'Workout', path: 'no-length.mp3', reason: 'noLength' },
      { folderId: 'Workout', path: 'broken.m4a', reason: 'unreadableTags' },
    ]);
  });

  it('counts each file read, and estimates the time left after 2 of 4 files take 60 seconds', async () => {
    const catalog = new MemoryMusicCatalog(['Workout']);
    const folderAccess = new FakeMusicFolderAccess();
    const read = { type: 'read' as const, tags: { lengthInSeconds: 200 } };
    folderAccess.setFolder('Workout', {
      'a.mp3': read,
      'b.mp3': read,
      'c.mp3': read,
      'd.mp3': read,
    });
    let seconds = 0;
    const clock = {
      now: () => {
        const now = new Date(seconds * 1000);
        seconds += 30;
        return now;
      },
    };
    const actor = await startScreen(catalog, folderAccess, clock);
    const progress = new Set<unknown>();
    actor.subscribe(({ context }) => progress.add(context.progress));

    const context = await scan(actor);

    expect([...progress].filter(step => step !== null)).toEqual([
      { readCount: 0, fileCount: 4, timeLeft: { type: 'unknown' } },
      { readCount: 1, fileCount: 4, timeLeft: { type: 'estimated', seconds: 90 } },
      { readCount: 2, fileCount: 4, timeLeft: { type: 'estimated', seconds: 60 } },
      { readCount: 3, fileCount: 4, timeLeft: { type: 'estimated', seconds: 30 } },
      { readCount: 4, fileCount: 4, timeLeft: { type: 'estimated', seconds: 0 } },
    ]);
    expect(context.progress).toBeNull();
  });

  it('drops the track of a deleted file and adds the track of a new file', async () => {
    const catalog = new MemoryMusicCatalog(['Workout']);
    const folderAccess = new FakeMusicFolderAccess();
    const read = { type: 'read' as const, tags: { lengthInSeconds: 200 } };
    folderAccess.setFolder('Workout', { 'old.mp3': read });
    const actor = await startScreen(catalog, folderAccess);
    await scan(actor);
    folderAccess.setFolder('Workout', { 'new.mp3': read });

    await scan(actor);

    expect(catalog.tracks.map(track => track.path)).toEqual(['new.mp3']);
  });

  it('keeps the tracks of a missing folder and a refused folder, marks both, and scans the third', async () => {
    const catalog = new MemoryMusicCatalog(['Card', 'Private', 'Calm']);
    const read = { type: 'read' as const, tags: { lengthInSeconds: 200 } };
    const firstAccess = new FakeMusicFolderAccess();
    firstAccess.setFolder('Card', { 'card.mp3': read });
    firstAccess.setFolder('Private', { 'private.mp3': read });
    const firstActor = await startScreen(catalog, firstAccess);
    await scan(firstActor);
    const folderAccess = new FakeMusicFolderAccess();
    folderAccess.refuseFolder('Private');
    folderAccess.setFolder('Calm', { 'calm.mp3': read });
    const actor = await startScreen(catalog, folderAccess);

    const { summary } = await scan(actor);

    expect(summary.folders.map(folder => [folder.name, folder.problem])).toEqual([
      ['Card', 'notFound'],
      ['Private', 'noAccess'],
      ['Calm', null],
    ]);
    expect(catalog.tracks.map(track => track.path)).toEqual([
      'card.mp3',
      'private.mp3',
      'calm.mp3',
    ]);
  });

  it('marks a folder that disappears during its scan as not found, and lists none of its files', async () => {
    const catalog = new MemoryMusicCatalog(['Card']);
    const folderAccess = new FakeMusicFolderAccess();
    folderAccess.setFolder('Card', { 'a.mp3': { type: 'gone' } }, false);
    const actor = await startScreen(catalog, folderAccess);

    const { summary } = await scan(actor);

    expect(summary.folders).toEqual([{ id: 'Card', name: 'Card', problem: 'notFound' }]);
    expect(summary.unaddedFiles).toEqual([]);
  });

  it('keeps the tracks of the last scan and says the scan failed when the catalog cannot save', async () => {
    const catalog = new MemoryMusicCatalog(['Workout']);
    const folderAccess = new FakeMusicFolderAccess();
    folderAccess.setFolder('Workout', {
      'song.mp3': { type: 'read', tags: { lengthInSeconds: 200 } },
    });
    const actor = await startScreen(catalog, folderAccess);
    await scan(actor);
    vi.spyOn(catalog, 'saveScan').mockRejectedValue(new Error('The disk is full'));

    const context = await scan(actor);

    expect(context.notice).toEqual({ type: 'scanFailed' });
    expect(context.progress).toBeNull();
    expect(context.summary.trackCount).toBe(1);
  });

  it('leaves the catalog unchanged when the app closes during a scan', async () => {
    const catalog = new MemoryMusicCatalog(['Workout']);
    const folderAccess = new FakeMusicFolderAccess();
    const { heldRead, finishRead } = holdTagsRead();
    folderAccess.setFolder('Workout', { 'song.mp3': heldRead });
    const actor = await startScreen(catalog, folderAccess);
    actor.send({ type: 'scanRequested' });

    actor.send({ type: 'closed' });
    finishRead({ type: 'read', tags: { lengthInSeconds: 200 } });
    await heldRead;
    actor.send({ type: 'opened' });
    const { summary } = await waitUntilReady(actor);

    expect(summary.trackCount).toBe(0);
    expect(catalog.tracks).toEqual([]);
  });
});
