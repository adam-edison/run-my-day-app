import { createLibraryScreenMachine, toFoundTracks } from '@run-my-day/core/library-screen';
import { useMachine } from '@xstate/react';
import { useMemo, useState } from 'react';

import { useAppClients } from '../../app.context';

export function useFoundTracks() {
  const { musicCatalog, dayAndTimeApi, deviceTimeZone, clock } = useAppClients();
  const [machine] = useState(() =>
    createLibraryScreenMachine({ catalog: musicCatalog, dayAndTimeApi })
  );
  const [snapshot, send] = useMachine(machine);
  const { tracks, dayAndTimeHistory, search, filter, sorts } = snapshot.context;
  const foundTracks = useMemo(
    () =>
      toFoundTracks({
        tracks,
        dayAndTimeHistory,
        search,
        filter,
        sorts,
        deviceTimeZone: deviceTimeZone.readTimeZone(),
        now: clock.now().toISOString(),
      }),
    [tracks, dayAndTimeHistory, search, filter, sorts, deviceTimeZone, clock]
  );

  return { snapshot, send, foundTracks };
}
