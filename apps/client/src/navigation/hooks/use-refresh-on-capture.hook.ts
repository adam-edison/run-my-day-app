import { useContext, useEffect, useRef } from 'react';

import { CapturedCountContext } from '../captured-count.context';

export function useRefreshOnCapture(refresh: () => void): void {
  const capturedCount = useContext(CapturedCountContext);
  const seenCount = useRef(capturedCount);

  useEffect(() => {
    if (capturedCount !== seenCount.current) {
      seenCount.current = capturedCount;
      refresh();
    }
  }, [capturedCount, refresh]);
}
