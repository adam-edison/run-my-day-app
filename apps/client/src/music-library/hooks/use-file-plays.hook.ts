import type { CatalogTrack } from '@run-my-day/core/music-library';
import { createFilePlaysMachine, type FilePlays } from '@run-my-day/core/track-play';
import { useMachine } from '@xstate/react';
import { useEffect, useState } from 'react';

import { useAppClients } from '../../app.context';
import type { DeviceDataEvent } from '../../device-data/device-data-event.domain';

const changeEvents: DeviceDataEvent[] = ['copyReplaced', 'changeQueued'];

export function useFilePlays(file: CatalogTrack): FilePlays | null {
  const { trackPlays, deviceData } = useAppClients();
  const [machine] = useState(() => createFilePlaysMachine(trackPlays, file));
  const [snapshot, send] = useMachine(machine);

  useEffect(
    () =>
      deviceData.subscribe(event => {
        if (changeEvents.includes(event)) {
          send({ type: 'refreshed' });
        }
      }),
    [deviceData, send]
  );

  return snapshot.context.plays;
}
