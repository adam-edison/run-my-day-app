import type { DeviceUserInterface } from '../device-data.domain';

export class DeviceUserClient implements DeviceUserInterface {
  private userId: string | null = null;

  read(): string | null {
    return this.userId;
  }

  remember(userId: string): void {
    this.userId = userId;
  }
}
