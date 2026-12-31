import { useCallback, useEffect, useRef, useState } from 'react';

import type { DeviceDataEvent } from '../../device-data/device-data-event.domain';
import { useRefreshOnReturn } from './use-refresh-on-return.hook';

export function useValueOnReturn<T>(
  load: (signal: AbortSignal) => Promise<T>,
  events?: DeviceDataEvent[]
): T | null {
  const [value, setValue] = useState<T | null>(null);
  const lastLoad = useRef<AbortController | null>(null);

  const refresh = useCallback(() => {
    lastLoad.current?.abort();
    const controller = new AbortController();
    lastLoad.current = controller;
    void load(controller.signal)
      .catch(() => null)
      .then(loaded => {
        if (!controller.signal.aborted) {
          setValue(loaded);
        }
      });
  }, [load]);

  useEffect(() => {
    refresh();
    return () => lastLoad.current?.abort();
  }, [refresh]);
  useRefreshOnReturn(refresh, events);

  return value;
}
