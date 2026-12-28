import { afterEach, describe, expect, it, vi } from 'vitest';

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

afterEach(() => {
  vi.useRealTimers();
});

describe('a scan that ends early', () => {
  it('follows "Music" from a stopped first scan to a cleared library', async () => {
    const catalog = new MemoryMusicCatalog(['Music']);
    const folderAccess = new FakeMusicFolderAccess();
    const { heldRead } = holdTagsRead();
    const actor = await startScreen(catalog, folderAccess);

    folderAccess.setFolder('Music', {
      'a.mp3': song,
      'b.mp3': song,
      'c.mp3': heldRead,
      'd.mp3': heldRead,
    });
    actor.send({ type: 'scanRequested' });
    await vi.waitFor(() =>
      expect(actor.getSnapshot().context.progress).toMatchObject({ readCount: 2, fileCount: 4 })
    );
    actor.send({ type: 'stopRequested' });
    const stopped = await waitUntilReady(actor);
    expect(catalog.listPaths()).toEqual(['a.mp3', 'b.mp3']);
    expect(stopped).toMatchObject({ summary: { trackCount: 2 }, progress: null, notice: null });

    folderAccess.readPaths = [];
    folderAccess.setFolder('Music', { 'a.mp3': song, 'b.mp3': song, 'c.mp3': song, 'd.mp3': song });
    await scan(actor);
    expect(folderAccess.readPaths).toEqual(['c.mp3', 'd.mp3']);
    expect(catalog.listPaths()).toEqual(['a.mp3', 'b.mp3', 'c.mp3', 'd.mp3']);

    folderAccess.setFolder('Music', {
      'b.mp3': song,
      'c.mp3': song,
      'd.mp3': song,
      'e.mp3': heldRead,
    });
    actor.send({ type: 'scanRequested' });
    await vi.waitFor(() =>
      expect(actor.getSnapshot().context.progress).toMatchObject({ readCount: 3 })
    );
    actor.send({ type: 'stopRequested' });
    await waitUntilReady(actor);
    expect(catalog.listPaths()).toEqual(['a.mp3', 'b.mp3', 'c.mp3', 'd.mp3']);

    folderAccess.setFolder('Music', { 'b.mp3': song, 'c.mp3': song, 'd.mp3': song });
    await scan(actor);
    expect(catalog.listPaths()).toEqual(['b.mp3', 'c.mp3', 'd.mp3']);

    folderAccess.readPaths = [];
    actor.send({ type: 'clearRequested' });
    const cleared = await waitUntilReady(actor);
    expect(cleared.summary).toEqual({
      folders: [{ id: 'Music', name: 'Music', problem: null }],
      trackCount: 0,
      unaddedFiles: [],
    });
    await scan(actor);
    expect(folderAccess.readPaths).toEqual(['b.mp3', 'c.mp3', 'd.mp3']);
  });

  it('keeps the library and ends when it is stopped while it looks for files', async () => {
    const catalog = new MemoryMusicCatalog(['Music']);
    const folderAccess = new FakeMusicFolderAccess();
    folderAccess.setFolder('Music', { 'a.mp3': song });
    const actor = await startScreen(catalog, folderAccess);
    await scan(actor);
    folderAccess.heldListing = new Promise(() => undefined);

    actor.send({ type: 'scanRequested' });
    actor.send({ type: 'stopRequested' });
    const { summary, notice } = await waitUntilReady(actor);

    expect(summary.trackCount).toBe(1);
    expect(notice).toBeNull();
    expect(folderAccess.listing?.signal.aborted).toBe(true);
  });

  it('keeps the 2 tracks it read before the app closed', async () => {
    const catalog = new MemoryMusicCatalog(['Music']);
    const folderAccess = new FakeMusicFolderAccess();
    const { heldRead } = holdTagsRead();
    folderAccess.setFolder('Music', { 'a.mp3': song, 'b.mp3': song, 'c.mp3': heldRead });
    const actor = await startScreen(catalog, folderAccess);
    actor.send({ type: 'scanRequested' });
    await vi.waitFor(() =>
      expect(actor.getSnapshot().context.progress).toMatchObject({ readCount: 2 })
    );

    actor.send({ type: 'closed' });
    actor.send({ type: 'opened' });
    const { summary } = await waitUntilReady(actor);

    expect(summary.trackCount).toBe(2);
  });

  it('says that it failed, and can start again, after 60 seconds without progress', async () => {
    vi.useFakeTimers({ now: new Date('2026-12-28T09:00:00.000Z') });
    const catalog = new MemoryMusicCatalog(['Music']);
    const folderAccess = new FakeMusicFolderAccess();
    const { heldRead } = holdTagsRead();
    folderAccess.setFolder('Music', { 'a.mp3': song, 'b.mp3': heldRead });
    const actor = await startScreen(catalog, folderAccess, { now: () => new Date() });
    actor.send({ type: 'scanRequested' });

    await vi.advanceTimersByTimeAsync(59_000);
    expect(actor.getSnapshot().context.progress).toMatchObject({ readCount: 1, fileCount: 2 });
    await vi.advanceTimersByTimeAsync(2000);

    const { notice, progress, summary } = actor.getSnapshot().context;
    expect(notice).toEqual({ type: 'scanFailed' });
    expect(progress).toBeNull();
    expect(summary.trackCount).toBe(1);
    folderAccess.setFolder('Music', { 'a.mp3': song, 'b.mp3': song });
    const context = await scan(actor);
    expect(context).toMatchObject({ notice: null, summary: { trackCount: 2 } });
  });

  it('continues after 18 minutes in the background, and leaves them out of the time left', async () => {
    vi.useFakeTimers({ now: new Date('2026-12-28T09:00:00.000Z') });
    const catalog = new MemoryMusicCatalog(['Music']);
    const folderAccess = new FakeMusicFolderAccess();
    const first = holdTagsRead();
    const second = holdTagsRead();
    const third = holdTagsRead();
    folderAccess.setFolder('Music', {
      'a.mp3': first.heldRead,
      'b.mp3': second.heldRead,
      'c.mp3': third.heldRead,
    });
    const actor = await startScreen(catalog, folderAccess, { now: () => new Date() });
    actor.send({ type: 'scanRequested' });
    await vi.advanceTimersByTimeAsync(10_000);
    first.finishRead(song);
    await vi.advanceTimersByTimeAsync(0);

    actor.send({ type: 'pageHidden' });
    await vi.advanceTimersByTimeAsync(18 * 60_000);
    actor.send({ type: 'pageShown' });
    await vi.advanceTimersByTimeAsync(10_000);
    second.finishRead(song);
    await vi.advanceTimersByTimeAsync(0);

    expect(actor.getSnapshot().context.progress).toEqual({
      type: 'files',
      readCount: 2,
      fileCount: 3,
      timeLeft: { type: 'estimated', seconds: 10 },
    });
    third.finishRead(song);
    await vi.advanceTimersByTimeAsync(0);
    expect(actor.getSnapshot().context).toMatchObject({ notice: null, summary: { trackCount: 3 } });
  });
});
