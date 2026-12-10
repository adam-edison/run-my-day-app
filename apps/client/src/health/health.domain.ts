import type { HealthReport } from '@run-my-day/core/contract';

import type { ServerConnectionInterface } from '../server-connection/server-connection.domain';

export interface HealthApiInterface {
  checkHealth(signal: AbortSignal): Promise<HealthReport>;
}

export interface HealthApiClientInput {
  serverConnection: ServerConnectionInterface;
}

export type HealthCheckResult = { api: HealthApiInterface } & (
  { message: string } | { failure: Error }
);
