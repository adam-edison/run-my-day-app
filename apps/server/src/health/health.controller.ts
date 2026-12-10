import type { HealthReport } from '@run-my-day/core/contract';

import type { HealthReaderInterface } from './health.domain';

export class HealthController implements HealthReaderInterface {
  private readonly healthService: HealthReaderInterface;

  constructor({ healthService }: { healthService: HealthReaderInterface }) {
    this.healthService = healthService;
  }

  readHealth(): HealthReport {
    return this.healthService.readHealth();
  }
}
