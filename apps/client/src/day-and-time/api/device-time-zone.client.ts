import type { DeviceTimeZoneInterface } from '../day-and-time.domain';

export class DeviceTimeZoneClient implements DeviceTimeZoneInterface {
  readTimeZone(): string {
    const format = new Intl.DateTimeFormat();
    return format.resolvedOptions().timeZone;
  }
}
