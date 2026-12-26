import { useEffect, useState } from 'react';

import { useAppClients } from '../../app.context';
import type {
  KeptScreenOn,
  ScreenKeeping,
  ScreenWakeLockInterface,
} from '../screen-wake-lock.domain';

export function useKeptScreenOn(isRunGoing: boolean): KeptScreenOn {
  const { screenWakeLock } = useAppClients();
  const [isWanted, setIsWanted] = useState(true);
  const [attempt, setAttempt] = useState(0);
  const [isRefused, setIsRefused] = useState(false);
  const isKeptOn = isRunGoing && isWanted;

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
  }, [screenWakeLock, isKeptOn, attempt]);

  const isOn = isWanted && !isRefused;

  return {
    isOn,
    isRefused: isWanted && isRefused,
    toggle(): void {
      if (isOn) {
        setIsWanted(false);
        return;
      }

      setIsWanted(true);
      setAttempt(count => count + 1);
    },
  };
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
