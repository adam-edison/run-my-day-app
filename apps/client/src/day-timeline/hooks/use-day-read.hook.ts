import { createDayReadMachine } from '@run-my-day/core/day-timeline';
import { useMachine } from '@xstate/react';
import { useCallback, useEffect, useState } from 'react';

import { useAppClients } from '../../app.context';

export function useDayRead(date: string | null) {
  const { calendarApi } = useAppClients();
  const [machine] = useState(() => createDayReadMachine(calendarApi));
  const [snapshot, send] = useMachine(machine);
  const readAgain = useCallback(() => send({ type: 'readAgain' }), [send]);

  useEffect(() => send({ type: 'dayShown', date }), [send, date]);

  return { dayRead: snapshot.context.read, readAgain };
}
