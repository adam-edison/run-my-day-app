import { describe, expect, it, vi } from 'vitest';

import {
  FakeMusicFolderAccess,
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

  it.each([
    ['allowed', null],
    ['refused', { type: 'listedNotAllowed', folderId: 'music', folderName: 'Music' }],
  ] as const)(
    'asks for access to the listed folder "Music" again, and after the answer "%s" shows the message %j',
    async (answer, notice) => {
      const folderAccess = new FakeMusicFolderAccess();
      folderAccess.nextPick = {
        type: 'listedNotAllowed',
        folderId: 'music',
        folderName: 'Music',
      };
      folderAccess.accessAnswer = answer;
      const actor = await startScreen(new MemoryMusicCatalog(['Music']), folderAccess);
      actor.send({ type: 'addRequested' });
      await waitUntilReady(actor);

      actor.send({ type: 'accessRequested', folderId: 'music' });
      const context = await waitUntilReady(actor);

      expect(folderAccess.askedIds).toEqual(['music']);
      expect(context.notice).toEqual(notice);
    }
  );

  it('keeps the message when the browser cannot ask for access to "Music" again', async () => {
    const folderAccess = new FakeMusicFolderAccess();
    folderAccess.nextPick = { type: 'listedNotAllowed', folderId: 'music', folderName: 'Music' };
    vi.spyOn(folderAccess, 'requestAccess').mockRejectedValue(new Error('The storage is blocked'));
    const actor = await startScreen(new MemoryMusicCatalog(['Music']), folderAccess);
    actor.send({ type: 'addRequested' });
    await waitUntilReady(actor);

    actor.send({ type: 'accessRequested', folderId: 'music' });
    const context = await waitUntilReady(actor);

    expect(context.notice).toMatchObject({ type: 'listedNotAllowed', folderName: 'Music' });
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

  it('takes a removed folder off the list when its stored handle cannot be deleted', async () => {
    const folderAccess = new FakeMusicFolderAccess();
    vi.spyOn(folderAccess, 'forgetFolder').mockRejectedValue(new Error('The storage is blocked'));
    const actor = await startScreen(new MemoryMusicCatalog(['Workout']), folderAccess);

    actor.send({ type: 'removeRequested', folderId: 'Workout' });
    const context = await waitUntilReady(actor);

    expect(context.summary.folders).toEqual([]);
    expect(context.notice).toBeNull();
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
