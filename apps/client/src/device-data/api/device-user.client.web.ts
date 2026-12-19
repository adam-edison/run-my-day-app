import type { DeviceUserInterface } from '../device-data.domain';

const DEVICE_USER_KEY = 'run-my-day-device-user';

export class DeviceUserClient implements DeviceUserInterface {
  read(): string | null {
    try {
      return localStorage.getItem(DEVICE_USER_KEY);
    } catch {
      return null;
    }
  }

  remember(userId: string): void {
    try {
      localStorage.setItem(DEVICE_USER_KEY, userId);
    } catch {
      return;
    }
  }
}
