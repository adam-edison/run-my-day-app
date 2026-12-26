import type { TestProject } from 'vitest/node';

import type { TestPostgres } from './database.domain';
import { prepareTestDatabase } from './prepare-test-database';
import { startTestPostgres } from './test-postgres';

export default async function startSharedPostgres(
  project: TestProject
): Promise<() => Promise<void>> {
  const testPostgres = await startTestPostgres();

  await prepareOrStopPostgres(testPostgres);

  project.provide('databaseSettings', testPostgres.settings);
  return testPostgres.stop;
}

async function prepareOrStopPostgres(testPostgres: TestPostgres): Promise<void> {
  try {
    await prepareTestDatabase(testPostgres.settings);
  } catch (error) {
    await stopAndRethrow(testPostgres, error);
  }
}

async function stopAndRethrow(testPostgres: TestPostgres, error: unknown): Promise<never> {
  await testPostgres.stop();
  throw error;
}
