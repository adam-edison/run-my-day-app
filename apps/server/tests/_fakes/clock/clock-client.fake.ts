import type { MaintenanceClockClientInterface } from '../../../src/clock/clock.domain';
import { createUnendingPromise } from '../unending-promise.fake';

export class ClockClientFake implements MaintenanceClockClientInterface {
  currentTime: Date;
  hourWaitCount = 0;
  private readonly hours: Promise<void>[];

  constructor(currentTime: Date, passingHourCount = 0) {
    this.currentTime = currentTime;
    const passingHours = Array.from({ length: passingHourCount }, () => Promise.resolve());
    const unendingHour = createUnendingPromise();
    this.hours = [...passingHours, unendingHour];
  }

  now(): Date {
    return this.currentTime;
  }

  async waitForMilliseconds(milliseconds: number): Promise<void> {
    this.currentTime = new Date(this.currentTime.getTime() + milliseconds);
  }

  async waitForNextHour(): Promise<void> {
    const hour = this.hours[this.hourWaitCount];
    this.hourWaitCount += 1;
    await hour;
  }
}
