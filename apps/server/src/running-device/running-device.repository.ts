import { type RunningDevice, toCurrentRunningDevice } from '@run-my-day/core/running-device';
import { eq, sql } from 'drizzle-orm';

import type { DatabaseTransaction } from '../database/database.domain';
import type {
  RunningDeviceRepositoryInput,
  RunningDeviceRepositoryInterface,
} from './running-device.domain';
import { runningDevice } from './running-device.schema';

const runningDeviceColumns = {
  deviceId: runningDevice.deviceId,
  takenAt: runningDevice.takenAt,
  savedAt: runningDevice.savedAt,
  runs: runningDevice.runs,
  background: runningDevice.background,
  eventMemory: runningDevice.eventMemory,
};

export class RunningDeviceRepository implements RunningDeviceRepositoryInterface {
  private readonly transaction: DatabaseTransaction;

  constructor({ databaseTransaction }: RunningDeviceRepositoryInput) {
    this.transaction = databaseTransaction;
  }

  async lockRunningDevices(userId: string): Promise<RunningDevice[]> {
    await this.transaction.execute(
      sql`select pg_advisory_xact_lock(hashtext('running_device'), hashtext(${userId}))`
    );
    return this.findRunningDevices(userId);
  }

  async findRunningDevices(userId: string): Promise<RunningDevice[]> {
    const ownedByUser = eq(runningDevice.userId, userId);
    const select = this.transaction.select(runningDeviceColumns).from(runningDevice);
    const stored = await select.where(ownedByUser);
    return stored.map(toCurrentRunningDevice);
  }

  async saveRunningDevice(saved: RunningDevice, userId: string): Promise<void> {
    await this.transaction
      .insert(runningDevice)
      .values({ ...saved, userId })
      .onConflictDoUpdate({ target: runningDevice.userId, set: saved });
  }
}
