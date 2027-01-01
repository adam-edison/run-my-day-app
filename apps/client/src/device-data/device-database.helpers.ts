import { sql } from 'drizzle-orm';
import { migrate } from 'drizzle-orm/expo-sqlite/migrator';

import type { DeviceDatabase } from './device-data.domain';

const TIME_SHARED_BY_TWO_MIGRATIONS = 1_798_475_444_224;
const TIME_OF_DROP_INBOX_STATUS = 1_798_475_445_224;

export async function updateDeviceDatabase(
  database: DeviceDatabase,
  deviceMigrations: Parameters<typeof migrate>[1]
): Promise<void> {
  separateSharedMigrationTime(database);
  await migrate(database, deviceMigrations);
}

function separateSharedMigrationTime(database: DeviceDatabase): void {
  const migrationTables = database.all(
    sql`select name from sqlite_master where type = 'table' and name = '__drizzle_migrations'`
  );

  if (migrationTables.length === 0) {
    return;
  }

  database.run(
    sql`update __drizzle_migrations set created_at = ${TIME_OF_DROP_INBOX_STATUS}
      where created_at = ${TIME_SHARED_BY_TWO_MIGRATIONS}`
  );
}
