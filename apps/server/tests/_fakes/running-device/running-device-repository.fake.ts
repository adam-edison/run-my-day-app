import type { RunningDevice } from '@run-my-day/core/running-device';

import type { RunningDeviceRepositoryInterface } from '../../../src/running-device/running-device.domain';

export class RunningDeviceRepositoryFake implements RunningDeviceRepositoryInterface {
  private readonly devicesByUser = new Map<string, RunningDevice>();

  async lockRunningDevices(userId: string): Promise<RunningDevice[]> {
    return this.findRunningDevices(userId);
  }

  async findRunningDevices(userId: string): Promise<RunningDevice[]> {
    const saved = this.devicesByUser.get(userId);
    return saved === undefined ? [] : [structuredClone(saved)];
  }

  async saveRunningDevice(runningDevice: RunningDevice, userId: string): Promise<void> {
    this.devicesByUser.set(userId, structuredClone(runningDevice));
  }
}
