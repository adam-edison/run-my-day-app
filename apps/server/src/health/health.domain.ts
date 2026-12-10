import type { HealthReport } from '@run-my-day/core/contract';

export interface HealthReaderInterface {
  readHealth(): HealthReport;
}
