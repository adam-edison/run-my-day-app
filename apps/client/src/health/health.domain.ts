import type { HealthReport } from '@run-my-day/core/contract';

import type { ServerConnectionInterface } from '../api/api.domain';

export interface HealthApiInterface {
  checkHealth(signal: AbortSignal): Promise<HealthReport>;
}

export interface HealthApiClientInput {
  serverConnection: ServerConnectionInterface;
}
