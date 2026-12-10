import type { HealthReport } from '@run-my-day/core/contract';

import type { RpcClient } from '../api/api.domain';

export interface HealthApiInterface {
  checkHealth(signal: AbortSignal): Promise<HealthReport>;
}

export interface HealthApiClientInput {
  rpcClient: RpcClient;
}
