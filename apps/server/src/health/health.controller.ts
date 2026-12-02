import type { HealthReport } from '@run-my-day/core/contract';

import type { HealthService } from './health.service';

export class HealthController {
  private readonly healthService: HealthService;

  constructor({ healthService }: { healthService: HealthService }) {
    this.healthService = healthService;
  }

  readHealth(): HealthReport {
    return this.healthService.readHealth();
  }
}
