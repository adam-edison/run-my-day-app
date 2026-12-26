import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect } from 'react';
import { AppState } from 'react-native';

import { useAppClients } from '../../app.context';
import type { AppClients } from '../../app.domain';

export function useCalendarReadOnReturn(onRead: () => void): void {
  const { calendarApi, deviceData } = useAppClients();

  useEffect(
    () =>
      deviceData.subscribe(event => {
        if (event === 'calendarRead') {
          onRead();
        }
      }),
    [deviceData, onRead]
  );

  const readOnReturn = useCallback(() => {
    startRead(calendarApi);
    const subscription = AppState.addEventListener('change', appState => {
      if (appState === 'active') {
        startRead(calendarApi);
      }
    });
    return () => subscription.remove();
  }, [calendarApi]);
  useFocusEffect(readOnReturn);
}

function startRead(calendarApi: AppClients['calendarApi']): void {
  void calendarApi.readEvents().catch(() => undefined);
}
