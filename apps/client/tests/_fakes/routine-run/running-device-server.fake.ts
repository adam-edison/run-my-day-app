import { joinRunningDevices, type RunningDevice } from '@run-my-day/core/running-device';

import type { RunRecordResult } from '../../../src/routine-run/run-log.domain';
import type { RunningDeviceServerInterface } from '../../../src/routine-run/running-device.domain';

export class RunningDeviceServerFake implements RunningDeviceServerInterface {
  stored: RunningDevice | null = null;

  async readRunningDevice(): Promise<RunningDevice | null> {
    return this.stored;
  }

  async saveRunningDevice(sent: RunningDevice): Promise<RunRecordResult> {
    this.stored = joinRunningDevices({ stored: this.stored, sent, endedRunIds: [] });
    return { type: 'recorded' };
  }
}
