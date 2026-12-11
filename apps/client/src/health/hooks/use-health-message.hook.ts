import { createHealthMachine } from '@run-my-day/core/health';
import { useMachine } from '@xstate/react';
import { useState } from 'react';

import { SERVER_UNREACHABLE_MESSAGE } from '../../server-connection/server-connection.domain';
import { useAppClients } from '../../app.context';

export function useHealthMessage(): string {
  const { healthApi } = useAppClients();
  const [machine] = useState(() => createHealthMachine(healthApi));
  const [snapshot] = useMachine(machine);
  const { version, error } = snapshot.context;

  if (snapshot.value === 'failed') {
    throw error instanceof Error ? error : new Error('Health check failed', { cause: error });
  }

  if (snapshot.value === 'running') {
    return `The server is running version ${version}`;
  }

  if (snapshot.value === 'unreachable') {
    return SERVER_UNREACHABLE_MESSAGE;
  }

  return 'Getting the server version';
}
