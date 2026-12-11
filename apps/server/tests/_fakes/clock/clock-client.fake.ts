import type { MaintenanceClockClientInterface } from '../../../src/clock/clock.domain';
import { createUnendingPromise } from '../unending-promise.fake';

export class ClockClientFake implements MaintenanceClockClientInterface {
  currentTime: Date;
  hourWaitCount = 0;
  private readonly passingHourCount: number;

  constructor(currentTime: Date, passingHourCount = 0) {
    this.currentTime = currentTime;
    this.passingHourCount = passingHourCount;
  }

  now(): Date {
    return this.currentTime;
  }

  async waitForMilliseconds(milliseconds: number): Promise<void> {
    this.currentTime = new Date(this.currentTime.getTime() + milliseconds);
  }

  async waitForNextHour(): Promise<void> {
    this.hourWaitCount += 1;
    if (this.hourWaitCount > this.passingHourCount) {
      await createUnendingPromise();
    }
  }
}
