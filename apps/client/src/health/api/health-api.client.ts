import { type HealthReport, healthOutputSchema } from '@run-my-day/core/contract';

import type { ServerConnectionInterface } from '../../server-connection/server-connection.domain';
import type { HealthApiClientInput, HealthApiInterface } from '../health.domain';

export class HealthApiClient implements HealthApiInterface {
  private readonly serverConnection: ServerConnectionInterface;

  constructor({ serverConnection }: HealthApiClientInput) {
    this.serverConnection = serverConnection;
  }

  async checkHealth(signal: AbortSignal): Promise<HealthReport> {
    const report = await this.serverConnection.rpc.health({}, { signal });
    return healthOutputSchema.parse(report);
  }
}
