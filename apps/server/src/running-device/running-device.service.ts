import { joinRunningDevices, type RunningDevice } from '@run-my-day/core/running-device';

import type { ActivityLogServiceInterface } from '../activity-log/activity-log.domain';
import type {
  RunningDeviceRepositoryInterface,
  RunningDeviceServiceInput,
  RunningDeviceServiceInterface,
} from './running-device.domain';

export class RunningDeviceService implements RunningDeviceServiceInterface {
  private readonly runningDeviceRepository: RunningDeviceRepositoryInterface;
  private readonly activityLogService: ActivityLogServiceInterface;
  private readonly userId: string;

  constructor(input: RunningDeviceServiceInput) {
    this.userId = input.signedInUser.id;
    this.runningDeviceRepository = input.runningDeviceRepository;
    this.activityLogService = input.activityLogService;
  }

  findRunningDevices(): Promise<RunningDevice[]> {
    return this.runningDeviceRepository.findRunningDevices(this.userId);
  }

  async saveRunningDevice(sent: RunningDevice): Promise<void> {
    const [stored = null] = await this.runningDeviceRepository.lockRunningDevices(this.userId);
    const runs = [...(stored?.runs ?? []), ...sent.runs];
    const runIds = runs.map(run => run.runId);
    const endedRunIds = await this.activityLogService.findEndedRunIds(runIds);
    const joined = joinRunningDevices({ stored, sent, endedRunIds });
    await this.runningDeviceRepository.saveRunningDevice(joined, this.userId);
  }
}
