import { drizzle } from 'drizzle-orm/expo-sqlite';
import { migrate } from 'drizzle-orm/expo-sqlite/migrator';
import { openDatabaseAsync } from 'expo-sqlite';

import migrations from '../../../drizzle/migrations';
import type { DeviceDatabase, DeviceDatabaseInterface } from '../device-database.domain';

const DATABASE_NAME = 'run-my-day.db';

export class DeviceDatabaseClient implements DeviceDatabaseInterface {
  private opening: Promise<DeviceDatabase> | null = null;

  open(): Promise<DeviceDatabase> {
    this.opening ??= openDeviceDatabase().catch((error: unknown) => {
      this.opening = null;
      throw error;
    });
    return this.opening;
  }
}

async function openDeviceDatabase(): Promise<DeviceDatabase> {
  const sqlite = await openDatabaseAsync(DATABASE_NAME);
  await sqlite.execAsync('PRAGMA foreign_keys = ON');
  const database = drizzle(sqlite);
  await migrate(database, migrations);
  return database;
}
