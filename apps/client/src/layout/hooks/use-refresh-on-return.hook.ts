import { useFocusEffect } from 'expo-router';
import { useCallback, useRef } from 'react';

import type { RefreshEvent } from '../layout.domain';

export function useRefreshOnReturn(send: (event: RefreshEvent) => void): () => void {
  const hasFocused = useRef(false);
  const refresh = useCallback(() => send({ type: 'refreshed' }), [send]);

  const refreshOnReturn = useCallback(() => {
    if (hasFocused.current) {
      refresh();
    }
    hasFocused.current = true;
  }, [refresh]);
  useFocusEffect(refreshOnReturn);

  return refresh;
}
