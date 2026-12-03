import type { TestProject } from 'vitest/node';

import type { DatabaseTestSettings } from './database-test-settings';
import { runMigrations } from './run-migrations';
import { startTestPostgres } from './test-postgres';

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
