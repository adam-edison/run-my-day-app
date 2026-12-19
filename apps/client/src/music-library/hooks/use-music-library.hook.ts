import {
  createMusicLibraryScreenMachine,
  type MusicLibraryScreenState,
} from '@run-my-day/core/music-library-screen';
import { useMachine } from '@xstate/react';
import { useState } from 'react';

import { useAppClients } from '../../app.context';

export function useMusicLibrary() {
  const { musicCatalog, musicFolderAccess } = useAppClients();
  const [machine] = useState(() =>
    createMusicLibraryScreenMachine({ catalog: musicCatalog, folderAccess: musicFolderAccess })
  );
  const [snapshot, send] = useMachine(machine);
  const state: MusicLibraryScreenState = { phase: snapshot.value, ...snapshot.context };

  return {
    state,
    retryLoad(): void {
      send({ type: 'retried' });
    },
    addFolder(): void {
      send({ type: 'addRequested' });
    },
    removeFolder(folderId: string): void {
      send({ type: 'removeRequested', folderId });
    },
    scan(): void {
      send({ type: 'scanRequested' });
    },
  };
}
