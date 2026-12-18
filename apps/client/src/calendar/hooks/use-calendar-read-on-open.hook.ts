import { useEffect } from 'react';

import { useAppClients } from '../../app.context';

export function useCalendarReadOnOpen(isAppShown: boolean): void {
  const { calendarApi } = useAppClients();

  useEffect(() => {
    if (!isAppShown) {
      return;
    }

    void calendarApi.readEvents().catch(() => undefined);
  }, [calendarApi, isAppShown]);
}
