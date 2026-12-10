import { once } from 'node:events';
import { resolve } from 'node:path';

import { expect, test as base } from '@playwright/test';

import { migrateTestDatabase } from '../../apps/server/tests/_fixtures/database/prepare-test-database';
import { startTestPostgres } from '../../apps/server/tests/_fixtures/database/test-postgres';
import {
  checkServerHealth,
  createServerEnv,
  findFreeServerAddress,
  startServerChild,
} from '../../apps/server/tests/_fixtures/server-child';
import type { ServerFixtures } from './server.domain';

const WEB_BUILD_FOLDER = resolve(import.meta.dirname, '../../apps/client/dist');
const POSTGRES_START_TIMEOUT_MILLISECONDS = 120_000;
const SERVER_START_TIMEOUT_MILLISECONDS = 15_000;

export const test = base.extend<object, ServerFixtures>({
  testPostgres: [
    async ({ browser: _browser }, use) => {
      const testPostgres = await startTestPostgres();
      try {
        await migrateTestDatabase(testPostgres.settings);
        await use(testPostgres);
      } finally {
        await testPostgres.stop();
      }
    },
    { scope: 'worker', timeout: POSTGRES_START_TIMEOUT_MILLISECONDS },
  ],

  baseURL: async ({ testPostgres }, use) => {
    const serverAddress = await findFreeServerAddress();
    const { baseUrl } = serverAddress;
    const serverEnv = createServerEnv(testPostgres.settings, serverAddress);
    const env = { ...serverEnv, WEB_DIRECTORY: WEB_BUILD_FOLDER };
    const child = startServerChild(env, ['ignore', 'ignore', 'inherit']);
    const closed = once(child, 'close');

    try {
      await expect(() => checkServerHealth(baseUrl)).toPass({
        timeout: SERVER_START_TIMEOUT_MILLISECONDS,
      });
      await use(baseUrl);
    } finally {
      child.kill('SIGTERM');
      await closed;
    }
  },
});

export { expect };
