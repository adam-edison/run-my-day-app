import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';

import { parseMigrationDatabaseUrl } from '../../../src/database/database-settings';
import type { DatabaseTestSettings } from './database-test-settings';

const MIGRATIONS_FOLDER = new URL('../../../drizzle', import.meta.url).pathname;
const MIGRATION_TIMEOUT_MILLISECONDS = 30_000;

export async function runMigrations(
  settings: DatabaseTestSettings,
  timeoutMilliseconds = MIGRATION_TIMEOUT_MILLISECONDS
): Promise<void> {
  const connectionString = parseMigrationDatabaseUrl({ ...settings });
  const ownerDatabase = drizzle({
    connection: {
      connectionString,
      connectionTimeoutMillis: timeoutMilliseconds,
      statement_timeout: timeoutMilliseconds,
    },
  });
  const migration = migrate(ownerDatabase, { migrationsFolder: MIGRATIONS_FOLDER });
  await migration.finally(() => ownerDatabase.$client.end());
}
