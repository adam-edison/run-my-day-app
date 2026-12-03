import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';

import { parseMigrationDatabaseUrl } from '../../../src/database/database-settings';
import type { DatabaseTestSettings } from './database-test-settings';

const MIGRATIONS_FOLDER = new URL('../../../drizzle', import.meta.url).pathname;

export async function runMigrations(settings: DatabaseTestSettings): Promise<void> {
  const migrationUrl = parseMigrationDatabaseUrl({ ...settings });
  const ownerDatabase = drizzle(migrationUrl);
  const migration = migrate(ownerDatabase, { migrationsFolder: MIGRATIONS_FOLDER });
  await migration.finally(() => ownerDatabase.$client.end());
}
