import { runMigrations } from '../../apps/server/tests/_fixtures/database/run-migrations';
import { expect, test as testWithServer } from './test-with-server';

interface WorkerFixtures {
  migratedDatabase: void;
}

export const test = testWithServer.extend<object, WorkerFixtures>({
  migratedDatabase: [
    async ({ testPostgres }, use) => {
      await runMigrations(testPostgres.settings);
      await use();
    },
    { scope: 'worker', auto: true },
  ],
});

export { expect };
