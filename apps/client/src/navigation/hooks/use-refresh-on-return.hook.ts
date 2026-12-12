import { useFocusEffect } from 'expo-router';
import { useCallback, useRef } from 'react';

export function useRefreshOnReturn(refresh: () => void): void {
  const hasFocused = useRef(false);

  const refreshOnReturn = useCallback(() => {
    if (hasFocused.current) {
      refresh();
    }
    hasFocused.current = true;
  }, [refresh]);
  useFocusEffect(refreshOnReturn);
}
