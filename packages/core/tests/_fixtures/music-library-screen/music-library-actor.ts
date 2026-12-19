import { expect, onTestFinished, vi } from 'vitest';
import { type Actor, createActor } from 'xstate';

import { createMusicLibraryScreenMachine } from '../../../src/music-library-screen/music-library-screen.machine';
import type { FakeMusicFolderAccess, MemoryMusicCatalog } from './fake-music-library';

type MusicLibraryActor = Actor<ReturnType<typeof createMusicLibraryScreenMachine>>;

export async function startScreen(
  catalog: MemoryMusicCatalog,
  folderAccess: FakeMusicFolderAccess
): Promise<MusicLibraryActor> {
  const actor = createActor(createMusicLibraryScreenMachine({ catalog, folderAccess }));
  actor.start();
  onTestFinished(() => {
    actor.stop();
  });
  await waitUntilReady(actor);
  return actor;
}

export async function waitUntilReady(actor: MusicLibraryActor) {
  await vi.waitFor(() => {
    expect(actor.getSnapshot().value).toBe('ready');
  });
  return actor.getSnapshot().context;
}
