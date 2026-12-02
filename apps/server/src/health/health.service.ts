import type { HealthReport } from '@run-my-day/core/contract';

import type { ServerConfig } from '../config';

export class HealthService {
  private readonly version: string;

  constructor({ config }: { config: ServerConfig }) {
    this.version = config.version;
  }

  readHealth(): HealthReport {
    return { status: 'ok', version: this.version };
  }
}
