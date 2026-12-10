import type { HealthReport } from '@run-my-day/core/contract';

import type { AppConfig } from '../app-config.domain';
import type { HealthReaderInterface } from './health.domain';

export class HealthService implements HealthReaderInterface {
  private readonly version: string;

  constructor({ config }: { config: AppConfig }) {
    this.version = config.version;
  }

  readHealth(): HealthReport {
    return { status: 'ok', version: this.version };
  }
}
