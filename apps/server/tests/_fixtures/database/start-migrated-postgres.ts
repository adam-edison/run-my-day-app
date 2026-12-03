import type { TestPostgres } from './database-test-settings';
import { runMigrations } from './run-migrations';
import { startTestPostgres } from './test-postgres';

export async function startMigratedPostgres(): Promise<TestPostgres> {
  const testPostgres = await startTestPostgres();

  try {
    await runMigrations(testPostgres.settings);
  } catch (error) {
    await testPostgres.stop();
    throw error;
  }

  return testPostgres;
}
