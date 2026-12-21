import { toCalendarLastReadText } from '@run-my-day/core/calendar';
import { toDayAndTimeHistory } from '@run-my-day/core/day-and-time';
import type { DayAndTimeVersion } from '@run-my-day/core/day-and-time';
import { useEffect, useState } from 'react';

import { useAppClients } from '../../app.context';

export function useCalendarLastReadText(lastReadAt: string | null): string {
  const { dayAndTimeApi, deviceTimeZone, clock } = useAppClients();
  const [versions, setVersions] = useState<DayAndTimeVersion[]>([]);

  useEffect(() => {
    const controller = new AbortController();
    void dayAndTimeApi
      .listDayAndTimeHistory(controller.signal)
      .then(setVersions)
      .catch(() => undefined);
    return () => controller.abort();
  }, [dayAndTimeApi]);

  const timeZone = deviceTimeZone.readTimeZone();
  const history = toDayAndTimeHistory(versions, timeZone);
  const now = clock.now();
  return toCalendarLastReadText({ lastReadAt, history, now: now.toISOString() });
}
