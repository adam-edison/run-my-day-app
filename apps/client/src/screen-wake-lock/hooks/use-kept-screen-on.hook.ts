import { useEffect, useState } from 'react';

import { useAppClients } from '../../app.context';
import type { ScreenKeeping, ScreenWakeLockInterface } from '../screen-wake-lock.domain';

export function useKeptScreenOn(isKeptOn: boolean) {
  const { screenWakeLock } = useAppClients();
  const [isRefused, setIsRefused] = useState(false);

  useEffect(() => {
    if (!isKeptOn) {
      return;
    }

    const keeping: ScreenKeeping = { held: null, isStopped: false, setIsRefused };
    void keepScreenOn(screenWakeLock, keeping);
    const stopListening = screenWakeLock.onPageShown(
      () => void keepScreenOn(screenWakeLock, keeping)
    );

    return () => {
      keeping.isStopped = true;
      stopListening();
      keeping.held?.release();
    };
  }, [screenWakeLock, isKeptOn]);

  return { isScreenOnRefused: isKeptOn && isRefused };
}

async function keepScreenOn(
  screenWakeLock: ScreenWakeLockInterface,
  keeping: ScreenKeeping
): Promise<void> {
  const lock = await screenWakeLock.keepScreenOn();
  if (keeping.isStopped) {
    lock?.release();
    return;
  }

  keeping.held?.release();
  keeping.held = lock;
  keeping.setIsRefused(lock === null);
}
