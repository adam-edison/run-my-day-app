import type { HealthApiInterface, HealthCheckResult } from '@run-my-day/core/health';

import { createUnendingPromise } from '../unending-promise.fake';

export class UnendingHealthApiFake implements HealthApiInterface {
  checkHealth(_signal: AbortSignal): Promise<HealthCheckResult> {
    return createUnendingPromise<HealthCheckResult>();
  }
}
