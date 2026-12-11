import { createHealthStore, type HealthState } from '@run-my-day/core/health';
import { useMemo, useSyncExternalStore } from 'react';

import { SERVER_UNREACHABLE_MESSAGE } from '../../server-connection/server-connection.domain';
import { useAppClients } from '../../app.context';

export function useHealthMessage(): string {
  const { healthApi } = useAppClients();
  const store = useMemo(() => createHealthStore(healthApi), [healthApi]);
  const { phase, version, error } = useSyncExternalStore(
    store.subscribe,
    store.getSnapshot,
    store.getSnapshot
  );

  if (phase === 'failed') {
    throw error instanceof Error ? error : new Error('Health check failed', { cause: error });
  }

  return toHealthMessage(phase, version);
}

function toHealthMessage(
  phase: Exclude<HealthState['phase'], 'failed'>,
  version: HealthState['version']
): string {
  if (phase === 'running') {
    return `The server is running version ${version}`;
  }

  if (phase === 'unreachable') {
    return SERVER_UNREACHABLE_MESSAGE;
  }

  return 'Getting the server version';
}
