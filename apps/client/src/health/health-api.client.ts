import type { HealthReport } from '@run-my-day/core/contract';

import { withRequestTimeout } from '../api/api.client';
import type { RpcClient } from '../api/api.domain';
import type { HealthApiClientInput, HealthApiInterface } from './health.domain';

export class HealthApiClient implements HealthApiInterface {
  private readonly rpcClient: RpcClient;

  constructor({ rpcClient }: HealthApiClientInput) {
    this.rpcClient = rpcClient;
  }

  checkHealth(signal: AbortSignal): Promise<HealthReport> {
    return this.rpcClient.health({}, { signal: withRequestTimeout(signal) });
  }
}
