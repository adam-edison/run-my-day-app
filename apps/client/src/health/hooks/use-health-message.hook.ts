import { useEffect, useState } from 'react';

import { SERVER_UNREACHABLE_MESSAGE } from '../../server-connection/server-connection.domain';
import { isServerRequestFailure } from '../../server-connection/server-connection.error';
import { useAppClients } from '../../app.context';
import type { HealthCheckResult } from '../health.domain';

const CHECKING_MESSAGE = 'Getting the server version';

export function useHealthMessage(): string {
  const { healthApi } = useAppClients();
  const [result, setResult] = useState<HealthCheckResult>({
    api: healthApi,
    message: CHECKING_MESSAGE,
  });

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    async function checkHealth(): Promise<void> {
      try {
        const report = await healthApi.checkHealth(signal);
        if (!signal.aborted) {
          setResult({ api: healthApi, message: `The server is running version ${report.version}` });
        }
      } catch (error) {
        if (signal.aborted) {
          return;
        }
        if (isServerRequestFailure(error)) {
          setResult({ api: healthApi, message: SERVER_UNREACHABLE_MESSAGE });
          return;
        }
        const failure =
          error instanceof Error ? error : new Error('Health check failed', { cause: error });
        setResult({ api: healthApi, failure });
      }
    }

    void checkHealth();
    return () => controller.abort();
  }, [healthApi]);

  if (result.api !== healthApi) {
    setResult({ api: healthApi, message: CHECKING_MESSAGE });
    return CHECKING_MESSAGE;
  }
  if ('failure' in result) {
    throw result.failure;
  }
  return result.message;
}
