import { useCallback, useEffect, useRef, useState } from 'react';

import { useRefreshOnReturn } from './use-refresh-on-return.hook';

export function useValueOnReturn<T>(load: (signal: AbortSignal) => Promise<T>): T | null {
  const [value, setValue] = useState<T | null>(null);
  const lastLoad = useRef<AbortController | null>(null);

  const refresh = useCallback(() => {
    lastLoad.current?.abort();
    const controller = new AbortController();
    lastLoad.current = controller;
    void load(controller.signal)
      .then(loaded => {
        if (!controller.signal.aborted) {
          setValue(loaded);
        }
      })
      .catch(() => undefined);
  }, [load]);

  useEffect(() => {
    refresh();
    return () => lastLoad.current?.abort();
  }, [refresh]);
  useRefreshOnReturn(refresh);

  return value;
}
