import { createDayTimelineMachine, toShownDay } from '@run-my-day/core/day-timeline';
import { useMachine } from '@xstate/react';
import { useCallback, useState } from 'react';

import { useAppClients } from '../../app.context';
import { useMinuteRender } from '../../clock/hooks/use-minute-render.hook';
import { useRefreshOnReturn } from '../../navigation/hooks/use-refresh-on-return.hook';
import { useRunningRoutine } from '../../routine-run/hooks/use-routine-run.hook';
import { useCalendarReadOnReturn } from './use-calendar-read-on-return.hook';
import { useDayRead } from './use-day-read.hook';

export function useDayTimeline(daysFromToday: number) {
  const { calendarApi, dayAndTimeApi, deviceTimeZone, clock } = useAppClients();
  const [machine] = useState(() => createDayTimelineMachine({ calendarApi, dayAndTimeApi }));
  const [snapshot, send] = useMachine(machine);
  const { isGoing: isRunGoing } = useRunningRoutine(false);
  useMinuteRender(clock);

  const { lists } = snapshot.context;
  const now = clock.now().toISOString();
  const timeZone = deviceTimeZone.readTimeZone();
  const savedDay = lists && {
    ...lists,
    deviceTimeZone: timeZone,
    now,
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
  useCalendarReadOnReturn(refresh, daysFromToday === 0);

  return {
    input: savedDay && { ...savedDay, dayRead },
    isRunGoing,
    hasFailed: snapshot.value === 'loadFailed',
    retry: refreshDay,
  };
}
