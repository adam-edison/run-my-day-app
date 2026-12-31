import type { CalendarEventsRead } from '@run-my-day/core/calendar';
import { usePathname } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { useAppClients } from '../../app.context';

const READ_AGE_MILLISECONDS = 60_000;

export function useCalendarReads(isAppShown: boolean): CalendarEventsRead | null {
  const { calendarApi, clock } = useAppClients();
  const pathname = usePathname();
  const [read, setRead] = useState<CalendarEventsRead | null>(null);
  const lastStartedAt = useRef<number | null>(null);

  const startRead = useCallback(() => {
    lastStartedAt.current = clock.now().getTime();
    void calendarApi
      .readEvents()
      .then(setRead)
      .catch(() => undefined);
  }, [calendarApi, clock]);

  useEffect(() => {
    const lastRead = lastStartedAt.current;
    const isReadOld =
      lastRead === null || clock.now().getTime() - lastRead >= READ_AGE_MILLISECONDS;

    if (isAppShown && isReadOld) {
      startRead();
    }
  }, [isAppShown, pathname, startRead, clock]);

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
