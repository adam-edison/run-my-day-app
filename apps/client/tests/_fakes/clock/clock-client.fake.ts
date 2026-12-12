import type { ClockClientInterface } from '../../../src/clock/clock.domain';

export class ClockClientFake implements ClockClientInterface {
  private readonly currentTime: Date;

  constructor(currentTime: Date) {
    this.currentTime = currentTime;
  }

  now(): Date {
    return this.currentTime;
  }
}
