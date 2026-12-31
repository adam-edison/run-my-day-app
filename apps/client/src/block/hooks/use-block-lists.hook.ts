import { type BlockScreenMoment, createBlockScreenMachine } from '@run-my-day/core/block-screen';
import { useMachine } from '@xstate/react';
import { useCallback, useState } from 'react';

import { useAppClients } from '../../app.context';
import { useMinuteRender } from '../../clock/hooks/use-minute-render.hook';
import type { DeviceDataEvent } from '../../device-data/device-data-event.domain';
import { useRefreshOnCapture } from '../../navigation/hooks/use-refresh-on-capture.hook';
import { useRefreshOnReturn } from '../../navigation/hooks/use-refresh-on-return.hook';

const listEvents: DeviceDataEvent[] = ['copyReplaced', 'calendarRead', 'calendarDisconnected'];

export function useBlockLists() {
  const clients = useAppClients();
  const { clock, deviceTimeZone } = clients;
  const [machine] = useState(() => createBlockScreenMachine(clients));
  const [snapshot, send] = useMachine(machine);
  const refresh = useCallback(() => send({ type: 'refreshed' }), [send]);
  useRefreshOnReturn(refresh, listEvents);
  useRefreshOnCapture(refresh);
  useMinuteRender(clock);
  const { lists } = snapshot.context;
  const now = clock.now().toISOString();
  const moment: BlockScreenMoment | null =
    lists === null ? null : { ...lists, deviceTimeZone: deviceTimeZone.readTimeZone(), now };

  return { hasFailed: snapshot.value === 'loadFailed', moment, refresh };
}
