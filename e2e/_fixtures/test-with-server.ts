/* eslint-disable no-empty-pattern -- Playwright requires an object pattern as the first fixture parameter */
import { cp, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

import { expect, test as base } from '@playwright/test';

import type { TestPostgres } from '../../apps/server/tests/_fixtures/database/database-test-settings';
import { runMigrations } from '../../apps/server/tests/_fixtures/database/run-migrations';
import { startTestPostgres } from '../../apps/server/tests/_fixtures/database/test-postgres';
import {
  checkServerHealth,
  createServerEnv,
  findFreeServerAddress,
  startServerChild,
  stopServerChild,
} from '../../apps/server/tests/_fixtures/server-child';

const WEB_BUILD_FOLDER = resolve(import.meta.dirname, '../../apps/app/dist');
const POSTGRES_START_TIMEOUT_MILLISECONDS = 120_000;
const SERVER_START_TIMEOUT_MILLISECONDS = 15_000;

interface WorkerFixtures {
  testPostgres: TestPostgres;
}

interface TestFixtures {
  webFolder: string;
}

export const test = base.extend<TestFixtures, WorkerFixtures>({
  testPostgres: [
    async ({}, use) => {
      const testPostgres = await startTestPostgres();
      await runMigrations(testPostgres.settings);
      await use(testPostgres);
      await testPostgres.stop();
    },
    { scope: 'worker', timeout: POSTGRES_START_TIMEOUT_MILLISECONDS },
  ],

  webFolder: async ({}, use) => {
    const webFolder = await mkdtemp(join(tmpdir(), 'run-my-day-web-'));
    await cp(WEB_BUILD_FOLDER, webFolder, { recursive: true });
    await use(webFolder);
    await rm(webFolder, { recursive: true });
  },

  baseURL: async ({ testPostgres, webFolder }, use) => {
    const serverAddress = await findFreeServerAddress();
    const { baseUrl } = serverAddress;
    const serverEnv = createServerEnv(testPostgres.settings, serverAddress);
    const env = { ...serverEnv, WEB_DIRECTORY: webFolder };
    const child = startServerChild(env, ['ignore', 'ignore', 'inherit']);
    await expect(() => checkServerHealth(baseUrl)).toPass({
      timeout: SERVER_START_TIMEOUT_MILLISECONDS,
    });
    await use(baseUrl);
    await stopServerChild(child);
  },
});

export { expect };
