import { createDayTimelineMachine, toShownDay } from '@run-my-day/core/day-timeline';
import { useMachine } from '@xstate/react';
import { useCallback, useEffect, useState } from 'react';

import { useAppClients } from '../../app.context';
import { useMinuteRender } from '../../clock/hooks/use-minute-render.hook';
import { useRefreshOnReturn } from '../../navigation/hooks/use-refresh-on-return.hook';
import { useRefreshWhileShown } from '../../navigation/hooks/use-refresh-while-shown.hook';
import { useBlocksOnNow, useRunningRoutine } from '../../routine-run/hooks/use-routine-run.hook';
import type { DeviceDataEvent } from '../../device-data/device-data-event.domain';
import { useDayRead } from './use-day-read.hook';

const listEvents = new Set<DeviceDataEvent>(['calendarRead', 'calendarDisconnected']);

export function useDayTimeline(daysFromToday: number) {
  const clients = useAppClients();
  const { deviceTimeZone, clock, deviceData } = clients;
  const [machine] = useState(() => createDayTimelineMachine(clients));
  const [snapshot, send] = useMachine(machine);
  const { isGoing: isRunGoing } = useRunningRoutine(false);
  useMinuteRender(clock);

  const { lists } = snapshot.context;
  const now = clock.now().toISOString();
  const blocksOnNow = useBlocksOnNow(now);
  const timeZone = deviceTimeZone.readTimeZone();
  const savedDay = lists && {
    ...lists,
    deviceTimeZone: timeZone,
    now,
    blocksOnNow,
    isRunGoing,
    daysFromToday,
    dayRead: null,
  };
  const shownDay = savedDay && toShownDay(savedDay);
  const { dayRead, readAgain } = useDayRead(shownDay?.needsRead ? shownDay.date : null);

  const refresh = useCallback(() => send({ type: 'refreshed' }), [send]);
  const refreshDay = useCallback(() => {
    refresh();
    readAgain();
  }, [refresh, readAgain]);
  useRefreshOnReturn(refreshDay);
  useRefreshWhileShown(refresh);
  useEffect(
    () =>
      deviceData.subscribe(event => {
        if (listEvents.has(event)) {
          refresh();
        }
      }),
    [deviceData, refresh]
  );

  return {
    input: savedDay && { ...savedDay, dayRead },
    isRunGoing,
    hasFailed: snapshot.value === 'loadFailed',
    retry: refreshDay,
  };
}
