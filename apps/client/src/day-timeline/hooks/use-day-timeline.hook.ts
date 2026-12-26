import { createDayTimelineMachine } from '@run-my-day/core/day-timeline';
import { useMachine } from '@xstate/react';
import { useCallback, useState } from 'react';

import { useAppClients } from '../../app.context';
import { useMinuteRender } from '../../clock/hooks/use-minute-render.hook';
import { useRefreshOnReturn } from '../../navigation/hooks/use-refresh-on-return.hook';
import { useRunningRoutine } from '../../routine-run/hooks/use-routine-run.hook';
import { useCalendarReadOnReturn } from './use-calendar-read-on-return.hook';

export function useDayTimeline() {
  const { calendarApi, dayAndTimeApi, deviceTimeZone, clock } = useAppClients();
  const [machine] = useState(() => createDayTimelineMachine({ calendarApi, dayAndTimeApi }));
  const [snapshot, send] = useMachine(machine);
  const refresh = useCallback(() => send({ type: 'refreshed' }), [send]);
  useRefreshOnReturn(refresh);
  useCalendarReadOnReturn(refresh);
  useMinuteRender(clock);
  const { isGoing: isRunGoing } = useRunningRoutine(false);

  const { lists } = snapshot.context;
  const now = clock.now().toISOString();
  const timeZone = deviceTimeZone.readTimeZone();
  return {
    input: lists === null ? null : { ...lists, deviceTimeZone: timeZone, now, isRunGoing },
    isRunGoing,
    hasFailed: snapshot.value === 'loadFailed',
    retry: refresh,
  };
}
