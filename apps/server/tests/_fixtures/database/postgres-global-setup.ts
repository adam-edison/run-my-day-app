import type { TestProject } from 'vitest/node';

import type { DatabaseTestSettings } from './database.domain';
import { prepareTestDatabase } from './prepare-test-database';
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

  try {
    await prepareTestDatabase(testPostgres.settings);
  } catch (error) {
    await testPostgres.stop();
    throw error;
  }

  project.provide('databaseSettings', testPostgres.settings);
  return testPostgres.stop;
}
