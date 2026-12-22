import { expect, onTestFinished, vi } from 'vitest';
import { createActor } from 'xstate';

import type { MusicLibraryActor } from '../../../src/music-library-screen/music-library-actor.domain';
import { createMusicLibraryScreenMachine } from '../../../src/music-library-screen/music-library-screen.machine';
import type { FakeMusicFolderAccess, MemoryMusicCatalog } from './fake-music-library';

export async function startScreen(
  catalog: MemoryMusicCatalog,
  folderAccess: FakeMusicFolderAccess,
  clock = { now: () => new Date('2026-12-21T09:00:00.000Z') }
): Promise<MusicLibraryActor> {
  const actor = createActor(createMusicLibraryScreenMachine({ catalog, folderAccess, clock }));
  actor.start();
  onTestFinished(() => {
    actor.stop();
  });
  actor.send({ type: 'opened' });
  await waitUntilReady(actor);
  return actor;
}

export async function waitUntilReady(actor: MusicLibraryActor) {
  await vi.waitFor(() => {
    expect(actor.getSnapshot().value).toBe('ready');
  });
  return actor.getSnapshot().context;
}

export async function scan(actor: MusicLibraryActor) {
  actor.send({ type: 'scanRequested' });
  return waitUntilReady(actor);
}
