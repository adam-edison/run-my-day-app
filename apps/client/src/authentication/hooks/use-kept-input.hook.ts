import { usePathname } from 'expo-router';
import { useEffect, useRef, useState } from 'react';

import { useAppClients } from '../../app.context';

export function useKeptInput<T>(key: string): T | null {
  const { keptInput } = useAppClients();
  const [kept] = useState(() => keptInput.read(key) as T | undefined);

  useEffect(() => keptInput.remove(key), [key, keptInput]);

  return kept ?? null;
}

export function useRestoreKeptInput<T>(
  key: string,
  isReady: boolean,
  restore: (kept: T) => void
): void {
  const kept = useKeptInput<T>(key);
  const isRestored = useRef(false);
  const latestRestore = useRef(restore);

  useEffect(() => {
    latestRestore.current = restore;
  }, [restore]);

  useEffect(() => {
    if (isReady && kept !== null && !isRestored.current) {
      isRestored.current = true;
      latestRestore.current(kept);
    }
  }, [isReady, kept]);
}

export function useKeepOnExpiry(key: string, value: unknown): void {
  const { keptInput, sessionState } = useAppClients();
  const latestValue = useRef(value);

  useEffect(() => {
    latestValue.current = value;
  }, [value]);

  useEffect(
    () => () => {
      const isExpired = sessionState.getSnapshot() === 'expired';

      if (isExpired && latestValue.current !== null) {
        keptInput.keep(key, latestValue.current);
      }
    },
    [key, keptInput, sessionState]
  );
}

export function useAddressKey(name: string): string {
  const pathname = usePathname();
  const [key] = useState(() => `${pathname} ${name}`);
  return key;
}
