import type { HealthApiInterface, HealthCheckResult } from '@run-my-day/core/health';

export class HealthApiFake implements HealthApiInterface {
  private readonly result: HealthCheckResult;

  constructor(result: HealthCheckResult = { kind: 'running', version: '0.0.0' }) {
    this.result = result;
  }

  async checkHealth(_signal: AbortSignal): Promise<HealthCheckResult> {
    return this.result;
  }
}
