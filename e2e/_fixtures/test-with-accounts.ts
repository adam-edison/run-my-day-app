import { runMigrations } from '../../apps/server/tests/_fixtures/database/run-migrations';
import { expect, test as testWithServer } from './test-with-server';

const MIGRATION_FIXTURE_TIMEOUT_MILLISECONDS = 60_000;

interface WorkerFixtures {
  migratedDatabase: void;
}

export const test = testWithServer.extend<object, WorkerFixtures>({
  migratedDatabase: [
    async ({ testPostgres }, use) => {
      await runMigrations(testPostgres.settings);
      await use();
    },
    { scope: 'worker', auto: true, timeout: MIGRATION_FIXTURE_TIMEOUT_MILLISECONDS },
  ],
});

export { expect };
