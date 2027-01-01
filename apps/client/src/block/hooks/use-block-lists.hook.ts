import { createBlockScreenMachine } from '@run-my-day/core/block-screen';
import type { PlanViewMoment } from '@run-my-day/core/plan-view';
import { useMachine } from '@xstate/react';
import { useCallback, useMemo, useState } from 'react';

import { useAppClients } from '../../app.context';
import { useMinuteRender } from '../../clock/hooks/use-minute-render.hook';
import { readMinute } from '../../clock/minute.helpers';
import type { DeviceDataEvent } from '../../device-data/device-data-event.domain';
import { useRefreshOnCapture } from '../../navigation/hooks/use-refresh-on-capture.hook';
import { useRefreshOnReturn } from '../../navigation/hooks/use-refresh-on-return.hook';
import { useRefreshWhileShown } from '../../navigation/hooks/use-refresh-while-shown.hook';
import { useBlocksOnNow } from '../../routine-run/hooks/use-routine-run.hook';

const listEvents: DeviceDataEvent[] = ['copyReplaced', 'calendarRead', 'calendarDisconnected'];

export function useBlockLists() {
  const clients = useAppClients();
  const { clock, deviceTimeZone } = clients;
  const [machine] = useState(() => createBlockScreenMachine(clients));
  const [snapshot, send] = useMachine(machine);
  const refresh = useCallback(() => send({ type: 'refreshed' }), [send]);
  useRefreshOnReturn(refresh, listEvents);
  useRefreshWhileShown(refresh);
  useRefreshOnCapture(refresh);
  useMinuteRender(clock);
  const { lists } = snapshot.context;
  const now = readMinute(clock);
  const timeZone = deviceTimeZone.readTimeZone();
  const blocksOnNow = useBlocksOnNow(now);
  const moment = useMemo<PlanViewMoment | null>(
    () => (lists === null ? null : { ...lists, deviceTimeZone: timeZone, now, blocksOnNow }),
    [lists, timeZone, now, blocksOnNow]
  );

  return { hasFailed: snapshot.value === 'loadFailed', moment, refresh };
}
