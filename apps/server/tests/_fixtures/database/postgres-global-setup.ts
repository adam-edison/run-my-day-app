import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import type { TestProject } from 'vitest/node';

import { parseMigrationDatabaseUrl } from '../../../src/database/database-settings';
import type { DatabaseTestSettings } from './database-test-settings';
import { startTestPostgres } from './test-postgres';

const MIGRATIONS_FOLDER = new URL('../../../drizzle', import.meta.url).pathname;

declare module 'vitest' {
  export interface ProvidedContext {
    databaseSettings: DatabaseTestSettings;
  }
}

export default async function startSharedPostgres(
  project: TestProject
): Promise<() => Promise<void>> {
  const testPostgres = await startTestPostgres();
  await runMigrations(testPostgres.settings);
  project.provide('databaseSettings', testPostgres.settings);
  return testPostgres.stop;
}

async function runMigrations(settings: DatabaseTestSettings): Promise<void> {
  const migrationUrl = parseMigrationDatabaseUrl({ ...settings });
  const ownerDatabase = drizzle(migrationUrl);
  await migrate(ownerDatabase, { migrationsFolder: MIGRATIONS_FOLDER });
  await ownerDatabase.$client.end();
}
