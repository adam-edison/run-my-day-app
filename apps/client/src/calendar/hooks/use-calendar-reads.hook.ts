import type { CalendarEventsRead } from '@run-my-day/core/calendar';
import { usePathname } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { useAppClients } from '../../app.context';

export function useCalendarReads(isAppShown: boolean): CalendarEventsRead | null {
  const { calendarApi } = useAppClients();
  const pathname = usePathname();
  const [read, setRead] = useState<CalendarEventsRead | null>(null);

  const startRead = useCallback(() => {
    void calendarApi
      .readEvents()
      .then(setRead)
      .catch(() => undefined);
  }, [calendarApi]);

  useEffect(() => {
    if (isAppShown) {
      startRead();
    }
  }, [isAppShown, pathname, startRead]);

  useEffect(() => (isAppShown ? watchReturn(startRead) : undefined), [isAppShown, startRead]);

  return read;
}

function watchReturn(onReturn: () => void): () => void {
  const appState = AppState.addEventListener('change', state => {
    if (state === 'active') {
      onReturn();
    }
  });
  const browserWindow = globalThis.document?.defaultView;
  browserWindow?.addEventListener('focus', onReturn);

  return () => {
    appState.remove();
    browserWindow?.removeEventListener('focus', onReturn);
  };
}
