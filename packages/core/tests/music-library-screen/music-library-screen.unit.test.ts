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
      { type: 'folders', checkedCount: 0, foundCount: 1 },
      { type: 'files', readCount: 0, fileCount: 4, timeLeft: { type: 'unknown' } },
      { type: 'files', readCount: 1, fileCount: 4, timeLeft: { type: 'estimated', seconds: 90 } },
      { type: 'files', readCount: 2, fileCount: 4, timeLeft: { type: 'estimated', seconds: 60 } },
      { type: 'files', readCount: 3, fileCount: 4, timeLeft: { type: 'estimated', seconds: 30 } },
      { type: 'files', readCount: 4, fileCount: 4, timeLeft: { type: 'estimated', seconds: 0 } },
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
    folderAccess.setFolder('Card', { 'a.mp3': { type: 'notRead' } }, 'notFound');
    const actor = await startScreen(catalog, folderAccess);

    const { summary } = await scan(actor);

    expect(summary.folders).toEqual([{ id: 'Card', name: 'Card', problem: 'notFound' }]);
    expect(summary.unaddedFiles).toEqual([]);
  });

  it('marks a folder that loses its access during its scan as no access, and keeps its track', async () => {
    const catalog = new MemoryMusicCatalog(['Card']);
    const folderAccess = new FakeMusicFolderAccess();
    folderAccess.setFolder('Card', { 'a.mp3': { type: 'read', tags: { lengthInSeconds: 200 } } });
    const actor = await startScreen(catalog, folderAccess);
    await scan(actor);
    folderAccess.setFolder('Card', { 'a.mp3': { type: 'unreadable' } }, 'noAccess');

    const { summary } = await scan(actor);

    expect(summary.folders).toEqual([{ id: 'Card', name: 'Card', problem: 'noAccess' }]);
    expect(summary.trackCount).toBe(1);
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
    folderAccess.modifiedAt = 2;
    vi.spyOn(catalog, 'saveFile').mockRejectedValue(new Error('The disk is full'));

    const context = await scan(actor);

    expect(context.notice).toEqual({ type: 'scanFailed' });
    expect(context.progress).toBeNull();
    expect(context.summary.trackCount).toBe(1);
  });

  it('adds no track of a file that is still being read when the app closes', async () => {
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
