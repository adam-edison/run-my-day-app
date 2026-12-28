import { afterEach, describe, expect, it, vi } from 'vitest';

import type { TagsRead } from '../../src/music-library-screen/music-library-screen.domain';
import {
  FakeMusicFolderAccess,
  holdTagsRead,
  MemoryMusicCatalog,
} from '../_fixtures/music-library-screen/fake-music-library';
import { startScreen } from '../_fixtures/music-library-screen/music-library-actor';

const song: TagsRead = { type: 'read', tags: { lengthInSeconds: 200 } };

afterEach(() => {
  vi.useRealTimers();
});

describe('a scan while the app is in the background', () => {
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

  it('leaves 18 minutes in the background out of the time left when a file ends just before the return', async () => {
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
    second.finishRead(song);
    await vi.advanceTimersByTimeAsync(0);
    actor.send({ type: 'pageShown' });

    expect(actor.getSnapshot().context.progress).toEqual({
      type: 'files',
      readCount: 2,
      fileCount: 3,
      timeLeft: { type: 'estimated', seconds: 10 },
    });
  });

  it('does not fail when the app goes to the background before the first folder is counted', async () => {
    vi.useFakeTimers({ now: new Date('2026-12-28T09:00:00.000Z') });
    const catalog = new MemoryMusicCatalog(['Music']);
    const folderAccess = new FakeMusicFolderAccess();
    const { heldRead, finishRead } = holdTagsRead();
    folderAccess.setFolder('Music', { 'a.mp3': heldRead });
    const actor = await startScreen(catalog, folderAccess, { now: () => new Date() });

    actor.send({ type: 'scanRequested' });
    actor.send({ type: 'pageHidden' });
    await vi.advanceTimersByTimeAsync(5 * 60_000);
    actor.send({ type: 'pageShown' });
    finishRead(song);
    await vi.advanceTimersByTimeAsync(0);

    expect(actor.getSnapshot().context).toMatchObject({ notice: null, summary: { trackCount: 1 } });
  });
});
