import { useCallback } from 'react';
import type { TextInputKeyPressEvent } from 'react-native';

export function useEnterIgnored() {
  return useCallback((event: TextInputKeyPressEvent) => {
    if (event.nativeEvent.key === 'Enter') {
      event.preventDefault();
    }
  }, []);
}
