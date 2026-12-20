import type { CalendarEventsRead } from '@run-my-day/core/calendar';
import { useEffect, useState } from 'react';

import { useAppClients } from '../../app.context';

export function useCalendarReadOnOpen(isAppShown: boolean): CalendarEventsRead | null {
  const { calendarApi } = useAppClients();
  const [read, setRead] = useState<CalendarEventsRead | null>(null);

  useEffect(() => {
    if (!isAppShown) {
      return;
    }

    void calendarApi
      .readEvents()
      .then(setRead)
      .catch(() => undefined);
  }, [calendarApi, isAppShown]);

  return read;
}
