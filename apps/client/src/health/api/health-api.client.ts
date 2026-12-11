import type { HealthApiInterface, HealthCheckResult } from '@run-my-day/core/health';

import type { ServerConnectionInterface } from '../../server-connection/server-connection.domain';
import { isServerRequestFailure } from '../../server-connection/server-connection.error';
import type { HealthApiClientInput } from '../health.domain';

export class HealthApiClient implements HealthApiInterface {
  private readonly serverConnection: ServerConnectionInterface;

  constructor({ serverConnection }: HealthApiClientInput) {
    this.serverConnection = serverConnection;
  }

  async checkHealth(signal: AbortSignal): Promise<HealthCheckResult> {
    try {
      const report = await this.serverConnection.rpc.health({}, { signal });

      return { kind: 'running', version: report.version };
    } catch (error) {
      return this.toFailureResult(error);
    }
  }

  private toFailureResult(error: unknown): HealthCheckResult {
    if (isServerRequestFailure(error)) {
      return { kind: 'unreachable' };
    }

    throw error;
  }
}
