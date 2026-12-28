import { joinRunningDevices, type RunningDevice } from '@run-my-day/core/running-device';

import type { RunRecordResult } from '../../../src/routine-run/run-log.domain';
import type { RunningDeviceServerInterface } from '../../../src/routine-run/running-device.domain';
import type { RunLogServerFake } from './run-log-server.fake';

export class RunningDeviceServerFake implements RunningDeviceServerInterface {
  stored: RunningDevice | null = null;
  private readonly runLog: Pick<RunLogServerFake, 'ends'>;

  constructor(runLog: Pick<RunLogServerFake, 'ends'>) {
    this.runLog = runLog;
  }

  async readRunningDevice(): Promise<RunningDevice | null> {
    return this.stored;
  }

  async saveRunningDevice(sent: RunningDevice): Promise<RunRecordResult> {
    const endedRunIds = this.runLog.ends.map(end => end.runId);
    this.stored = joinRunningDevices({ stored: this.stored, sent, endedRunIds });
    return { type: 'recorded' };
  }
}
