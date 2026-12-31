import { describe, expect, it, vi } from 'vitest';

import type { TagsRead } from '../../src/music-library-screen/music-library-screen.domain';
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

const song: TagsRead = { type: 'read', tags: { lengthInSeconds: 200 } };

describe('the files that a scan reads', () => {
  it('reads a file again after its change date changes, and keeps its added date', async () => {
    const catalog = new MemoryMusicCatalog(['Music']);
    const folderAccess = new FakeMusicFolderAccess();
    let now = new Date('2026-12-01T08:00:00.000Z');
    folderAccess.setFolder('Music', {
      'a.mp3': { type: 'read', tags: { title: 'Old', lengthInSeconds: 200 } },
    });
    const actor = await startScreen(catalog, folderAccess, { now: () => now });
    await scan(actor);
    now = new Date('2026-12-28T09:00:00.000Z');
    folderAccess.modifiedAt = 2;
    folderAccess.setFolder('Music', {
      'a.mp3': { type: 'read', tags: { title: 'New', lengthInSeconds: 200 } },
    });

    await scan(actor);

    expect(catalog.tracks.map(({ title, addedAt }) => [title, addedAt])).toEqual([
      ['New', '2026-12-01T08:00:00.000Z'],
    ]);
  });

  it('keeps an unchanged file on the list of files not added without reading it again', async () => {
    const catalog = new MemoryMusicCatalog(['Music']);
    const folderAccess = new FakeMusicFolderAccess();
    folderAccess.setFolder('Music', { 'broken.mp3': { type: 'unreadable' } });
    const actor = await startScreen(catalog, folderAccess);
    await scan(actor);
    folderAccess.readPaths = [];

    const { summary } = await scan(actor);

    expect(folderAccess.readPaths).toEqual([]);
    expect(summary.unaddedFiles).toEqual([
      { folderId: 'Music', path: 'broken.mp3', reason: 'unreadableTags' },
    ]);
  });

  it('adds the track of a file in the next scan after its first read failed', async () => {
    const catalog = new MemoryMusicCatalog(['Music']);
    const folderAccess = new FakeMusicFolderAccess();
    folderAccess.setFolder('Music', { 'a.mp3': { type: 'notRead' } });
    const actor = await startScreen(catalog, folderAccess);
    const { summary } = await scan(actor);
    expect(summary).toMatchObject({
      trackCount: 0,
      unaddedFiles: [{ folderId: 'Music', path: 'a.mp3', reason: 'unreadableTags' }],
    });
    folderAccess.setFolder('Music', { 'a.mp3': song });

    const next = await scan(actor);

    expect(next.summary).toMatchObject({ trackCount: 1, unaddedFiles: [] });
  });

  it('reads 8 of 9 files at the same time, and the ninth after one of them ends', async () => {
    const catalog = new MemoryMusicCatalog(['Music']);
    const folderAccess = new FakeMusicFolderAccess();
    const first = holdTagsRead();
    const others = holdTagsRead();
    const names = ['b', 'c', 'd', 'e', 'f', 'g', 'h', 'i'];
    const otherFiles = Object.fromEntries(names.map(name => [`${name}.mp3`, others.heldRead]));
    folderAccess.setFolder('Music', { 'a.mp3': first.heldRead, ...otherFiles });
    const actor = await startScreen(catalog, folderAccess);
    actor.send({ type: 'scanRequested' });

    await vi.waitFor(() => expect(folderAccess.readPaths).toHaveLength(8));
    expect(folderAccess.readPaths).not.toContain('i.mp3');
    first.finishRead(song);

    await vi.waitFor(() => expect(folderAccess.readPaths).toContain('i.mp3'));
    others.finishRead(song);
    const { summary } = await waitUntilReady(actor);
    expect(summary.trackCount).toBe(9);
  });

  it('shows 1 of 3 folders, and then 2 of 5 after two more folders are found', async () => {
    const catalog = new MemoryMusicCatalog(['Music']);
    const folderAccess = new FakeMusicFolderAccess();
    folderAccess.heldListing = new Promise(() => undefined);
    const actor = await startScreen(catalog, folderAccess);
    actor.send({ type: 'scanRequested' });

    folderAccess.listing?.reportFolders({ checkedCount: 1, foundCount: 3 });
    const early = actor.getSnapshot().context.progress;
    folderAccess.listing?.reportFolders({ checkedCount: 2, foundCount: 5 });
    const late = actor.getSnapshot().context.progress;

    expect(early).toEqual({ type: 'folders', checkedCount: 1, foundCount: 3 });
    expect(late).toEqual({ type: 'folders', checkedCount: 2, foundCount: 5 });
  });

  it('says that the library could not be cleared, and keeps the track, when the catalog fails', async () => {
    const catalog = new MemoryMusicCatalog(['Music']);
    const folderAccess = new FakeMusicFolderAccess();
    folderAccess.setFolder('Music', { 'a.mp3': song });
    const actor = await startScreen(catalog, folderAccess);
    await scan(actor);
    vi.spyOn(catalog, 'clearTracks').mockRejectedValue(new Error('The disk is full'));

    actor.send({ type: 'clearRequested' });
    const { notice, summary } = await waitUntilReady(actor);

    expect(notice).toEqual({ type: 'clearFailed' });
    expect(summary.trackCount).toBe(1);
  });
});
