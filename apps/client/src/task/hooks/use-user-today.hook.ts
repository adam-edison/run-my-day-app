import {
  type DayAndTimeVersion,
  toDayAndTimeHistory,
  toFirstDayOfWeekAt,
  toUserDate,
} from '@run-my-day/core/day-and-time';
import { useEffect, useState } from 'react';

import { useAppClients } from '../../app.context';
import type { UserToday } from '../repeat.domain';

export function useUserToday(): UserToday {
  const { dayAndTimeApi, deviceTimeZone, clock } = useAppClients();
  const [versions, setVersions] = useState<DayAndTimeVersion[]>([]);

  useEffect(() => {
    const controller = new AbortController();
    const listing = dayAndTimeApi.listDayAndTimeHistory(controller.signal);
    void listing.then(setVersions, () => undefined);
    return () => controller.abort();
  }, [dayAndTimeApi]);

  const moment = clock.now().toISOString();
  const timeZone = deviceTimeZone.readTimeZone();
  const history = toDayAndTimeHistory(versions, timeZone);
  const today = toUserDate(history, moment);
  const firstDayOfWeek = toFirstDayOfWeekAt(history, moment);
  return { today, firstDayOfWeek };
}
