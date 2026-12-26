import { useCallback, useEffect, useMemo, useState } from 'react';

import { useAppClients } from '../../app.context';
import type {
  KeptScreenOn,
  KeptScreenOnInput,
  ScreenKeeping,
  ScreenWakeLockInterface,
} from '../screen-wake-lock.domain';

export function useKeptScreenOn({ isRunGoing, isRunPageShown }: KeptScreenOnInput): KeptScreenOn {
  const { screenWakeLock } = useAppClients();
  const [isWanted, setIsWanted] = useState(true);
  const [attempt, setAttempt] = useState(0);
  const [isRefused, setIsRefused] = useState(false);
  const isKeptOn = isRunGoing && isRunPageShown && isWanted;

  if (!isRunGoing && !isWanted) {
    setIsWanted(true);
  }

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

  const toggle = useCallback(() => {
    if (isOn) {
      setIsWanted(false);
      return;
    }

    setIsWanted(true);
    setAttempt(count => count + 1);
  }, [isOn]);

  return useMemo(
    () => ({ isOn, isRefused: isWanted && isRefused, toggle }),
    [isOn, isWanted, isRefused, toggle]
  );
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
