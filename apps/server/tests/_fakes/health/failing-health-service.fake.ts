import type { HealthReport } from '@run-my-day/core/contract';

import type { HealthReaderInterface } from '../../../src/health/health.domain';

export class FailingHealthServiceFake implements HealthReaderInterface {
  readHealth(): HealthReport {
    throw new Error('Disk /var/secret-volume is full');
  }
}
