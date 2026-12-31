import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef } from 'react';
import { Platform } from 'react-native';

import { useAppClients } from '../../app.context';
import type { DeviceDataEvent } from '../../device-data/device-data-event.domain';

const copyEvents: DeviceDataEvent[] = ['copyReplaced'];

export function useRefreshOnReturn(refresh: () => void, events = copyEvents): void {
  const { deviceData } = useAppClients();
  const hasFocused = useRef(false);

  useEffect(() => {
    const refreshOnEvent = toEventListener(refresh, events);
    return deviceData.subscribe(refreshOnEvent);
  }, [deviceData, refresh, events]);

  const refreshOnReturn = useCallback(() => {
    if (hasFocused.current) {
      refresh();
    }
    hasFocused.current = true;
    const page = Platform.OS === 'web' ? globalThis.document : null;
    const refreshWhenShown = toShownListener(page, refresh);
    page?.addEventListener('visibilitychange', refreshWhenShown);

    return () => page?.removeEventListener('visibilitychange', refreshWhenShown);
  }, [refresh]);
  useFocusEffect(refreshOnReturn);
}

function toShownListener(page: Document | null, refresh: () => void) {
  return () => {
    if (page?.visibilityState === 'visible') {
      refresh();
    }
  };
}

function toEventListener(refresh: () => void, events: DeviceDataEvent[]) {
  return (event: DeviceDataEvent) => {
    if (events.includes(event)) {
      refresh();
    }
  };
}
