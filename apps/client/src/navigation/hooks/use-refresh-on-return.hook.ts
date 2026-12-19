import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef } from 'react';
import { Platform } from 'react-native';

import { useAppClients } from '../../app.context';
import type { DeviceDataEvent } from '../../device-data/device-data.domain';

export function useRefreshOnReturn(refresh: () => void): void {
  const { deviceData } = useAppClients();
  const hasFocused = useRef(false);

  useEffect(() => {
    const refreshOnCopy = toCopyListener(refresh);
    return deviceData.subscribe(refreshOnCopy);
  }, [deviceData, refresh]);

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

function toCopyListener(refresh: () => void) {
  return (event: DeviceDataEvent) => {
    if (event === 'copyReplaced') {
      refresh();
    }
  };
}
