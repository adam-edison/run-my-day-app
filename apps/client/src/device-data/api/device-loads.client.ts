import type { DeviceDatabase } from '../device-data.domain';
import { deviceTask } from '../device-data.schema';
import type { DeviceLoad } from '../device-load.domain';
import { readLoads } from '../device-store-rows.helpers';

export class DeviceLoadsClient {
  private readonly database: DeviceDatabase;
  private load: DeviceLoad | undefined;
  private hasSavedTasks = false;

  constructor(database: DeviceDatabase) {
    this.database = database;
  }

  readLoad(): DeviceLoad | undefined {
    this.load ??= readLoads(this.database).at(0);
    return this.load;
  }

  hasTasks(): boolean {
    this.hasSavedTasks ||= hasTaskRow(this.database);
    return this.hasSavedTasks;
  }

  forget(): void {
    this.load = undefined;
    this.hasSavedTasks = false;
  }
}

function hasTaskRow(database: DeviceDatabase): boolean {
  const row = database.select({ id: deviceTask.id }).from(deviceTask).limit(1).get();
  return row !== undefined;
}
