import type { DeviceTimeZoneInterface } from '../../../src/day-and-time/day-and-time.domain';

export class DeviceTimeZoneFake implements DeviceTimeZoneInterface {
  private readonly timeZone: string;

  constructor(timeZone: string) {
    this.timeZone = timeZone;
  }

  readTimeZone(): string {
    return this.timeZone;
  }
}
