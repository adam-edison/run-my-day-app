import { useFocusEffect } from 'expo-router';
import { useCallback, useRef } from 'react';
import { Platform } from 'react-native';

export function useRefreshOnReturn(refresh: () => void): void {
  const hasFocused = useRef(false);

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
