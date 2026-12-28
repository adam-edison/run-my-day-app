import type { RunningDevice } from '@run-my-day/core/running-device';

import type { RunRecordResult } from './run-log.domain';

export interface RunningDeviceServerInterface {
  readRunningDevice(signal: AbortSignal): Promise<RunningDevice | null>;
  saveRunningDevice(runningDevice: RunningDevice, signal: AbortSignal): Promise<RunRecordResult>;
}
