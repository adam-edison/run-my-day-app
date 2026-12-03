import type { TestProject } from 'vitest/node';

import type { DatabaseTestSettings } from './database-test-settings';
import { startMigratedPostgres } from './start-migrated-postgres';

declare module 'vitest' {
  export interface ProvidedContext {
    databaseSettings: DatabaseTestSettings;
  }
}

export default async function startSharedPostgres(
  project: TestProject
): Promise<() => Promise<void>> {
  const testPostgres = await startMigratedPostgres();
  project.provide('databaseSettings', testPostgres.settings);
  return testPostgres.stop;
}
