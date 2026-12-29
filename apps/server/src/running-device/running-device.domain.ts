import type { RunningDevice } from '@run-my-day/core/running-device';

import type { ActivityLogServiceInterface } from '../activity-log/activity-log.domain';
import type { api } from '../api/api.domain';
import type { SignedInUser } from '../authentication/authentication.domain';
import type { DatabaseTransaction } from '../database/database.domain';

export interface RunningDeviceRepositoryInterface {
  lockRunningDevices(userId: string): Promise<RunningDevice[]>;
  findRunningDevices(userId: string): Promise<RunningDevice[]>;
  saveRunningDevice(runningDevice: RunningDevice, userId: string): Promise<void>;
}

export interface RunningDeviceServiceInterface {
  findRunningDevices(): Promise<RunningDevice[]>;
  saveRunningDevice(sent: RunningDevice): Promise<void>;
}

export interface RunningDeviceRepositoryInput {
  databaseTransaction: DatabaseTransaction;
}

export interface RunningDeviceServiceInput {
  signedInUser: SignedInUser;
  runningDeviceRepository: RunningDeviceRepositoryInterface;
  activityLogService: ActivityLogServiceInterface;
}

export interface RunningDeviceControllerInput {
  userTransactionMiddleware: { signedInApi: ReturnType<typeof api.use> };
}
