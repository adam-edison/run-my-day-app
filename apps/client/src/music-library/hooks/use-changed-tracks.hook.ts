import { createChangedTracksScreenMachine } from '@run-my-day/core/changed-tracks-screen';
import { useMachine } from '@xstate/react';
import { useState } from 'react';

import { useAppClients } from '../../app.context';
import { useLibraryRefresh } from './use-library-refresh.hook';

export function useChangedTracks() {
  const { musicCatalog } = useAppClients();
  const [machine] = useState(() => createChangedTracksScreenMachine(musicCatalog));
  const [snapshot, send] = useMachine(machine);
  const refresh = useLibraryRefresh(send);

  return { phase: snapshot.value, changedTracks: snapshot.context.changedTracks, refresh };
}
