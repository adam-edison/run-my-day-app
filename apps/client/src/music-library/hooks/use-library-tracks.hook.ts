import { createLibraryScreenMachine, toTrackDay } from '@run-my-day/core/library-screen';
import { useMachine } from '@xstate/react';
import { useMemo, useState } from 'react';

import { useAppClients } from '../../app.context';

export function useLibraryTracks() {
  const { musicCatalog, dayAndTimeApi, deviceTimeZone, clock } = useAppClients();
  const [machine] = useState(() =>
    createLibraryScreenMachine({ catalog: musicCatalog, dayAndTimeApi })
  );
  const [snapshot, send] = useMachine(machine);
  const { dayAndTimeHistory } = snapshot.context;

  const trackDay = useMemo(
    () =>
      toTrackDay({
        dayAndTimeHistory,
        deviceTimeZone: deviceTimeZone.readTimeZone(),
        now: clock.now().toISOString(),
      }),
    [dayAndTimeHistory, deviceTimeZone, clock]
  );

  return { snapshot, send, trackDay };
}
