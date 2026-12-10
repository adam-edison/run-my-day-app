import { useEffect, useState } from 'react';

import { useAppClients } from '../app.context';
import type { HealthApiInterface } from './health.domain';

const CHECKING_MESSAGE = 'Getting the server version';
const UNREACHABLE_MESSAGE = 'The server cannot be reached';

export function useHealthMessage(): string {
  const { healthApi } = useAppClients();
  const [message, setMessage] = useState(CHECKING_MESSAGE);

  useEffect(() => {
    const controller = new AbortController();
    void fetchHealthMessage(healthApi, controller.signal).then(message => {
      if (!controller.signal.aborted) setMessage(message);
    });
    return () => {
      controller.abort();
    };
  }, [healthApi]);

  return message;
}

async function fetchHealthMessage(
  healthApi: HealthApiInterface,
  signal: AbortSignal
): Promise<string> {
  try {
    const answer = await healthApi.checkHealth(signal);
    return `The server is running version ${answer.version}`;
  } catch {
    return UNREACHABLE_MESSAGE;
  }
}
