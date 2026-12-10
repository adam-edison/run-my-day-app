import type { HealthReport } from '@run-my-day/core/contract';

import type { ServerConnectionInterface } from '../../server-connection/server-connection.domain';
import type { HealthApiClientInput, HealthApiInterface } from '../health.domain';

export class HealthApiClient implements HealthApiInterface {
  private readonly serverConnection: ServerConnectionInterface;

  constructor({ serverConnection }: HealthApiClientInput) {
    this.serverConnection = serverConnection;
  }

  checkHealth(signal: AbortSignal): Promise<HealthReport> {
    return this.serverConnection.rpc.health({}, { signal });
  }
}
