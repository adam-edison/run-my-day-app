import { setTimeout as wait } from 'node:timers/promises';

import type { MaintenanceClockClientInterface } from './clock.domain';

const MILLISECONDS_PER_HOUR = 3_600_000;

export class ClockClient implements MaintenanceClockClientInterface {
  now(): Date {
    return new Date();
  }

  async waitForNextHour(): Promise<void> {
    const millisecondsIntoHour = Date.now() % MILLISECONDS_PER_HOUR;
    await wait(MILLISECONDS_PER_HOUR - millisecondsIntoHour);
  }

  async waitForMilliseconds(milliseconds: number): Promise<void> {
    await wait(milliseconds);
  }
}
