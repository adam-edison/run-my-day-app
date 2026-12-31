import type { MusicLibraryScreenState } from '@run-my-day/core/music-library-screen';
import { useSelector } from '@xstate/react';

import { useAppClients } from '../../app.context';
import { useProvidedMusicLibrary } from './use-provided-music-library.hook';

export function useMusicLibrary() {
  const { musicFolderAccess } = useAppClients();
  const actor = useProvidedMusicLibrary();
  const snapshot = useSelector(actor, current => current);
  const phase = typeof snapshot.value === 'string' ? snapshot.value : 'scanning';
  const state: MusicLibraryScreenState = { phase, ...snapshot.context };

  return {
    state,
    isLoaded: phase !== 'closed' && phase !== 'loading' && phase !== 'loadFailed',
    support: musicFolderAccess.readSupport(),
    retryLoad(): void {
      actor.send({ type: 'retried' });
    },
    addFolder(): void {
      actor.send({ type: 'addRequested' });
    },
    requestAccess(folderId: string): void {
      actor.send({ type: 'accessRequested', folderId });
    },
    removeFolder(folderId: string): void {
      actor.send({ type: 'removeRequested', folderId });
    },
    scan(): void {
      actor.send({ type: 'scanRequested' });
    },
    stopScan(): void {
      actor.send({ type: 'stopRequested' });
    },
    clearLibrary(): void {
      actor.send({ type: 'clearRequested' });
    },
  };
}
