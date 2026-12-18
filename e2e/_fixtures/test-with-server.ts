import { once } from 'node:events';

import { expect, test as base } from '@playwright/test';

import { migrateTestDatabase } from '../../apps/server/tests/_fixtures/database/prepare-test-database';
import { startTestPostgres } from '../../apps/server/tests/_fixtures/database/test-postgres';
import { startTestImageStorage } from '../../apps/server/tests/_fixtures/image-storage/test-image-storage';
import {
  checkServerHealth,
  createServerEnv,
  findFreeServerAddress,
  startServerChild,
} from '../../apps/server/tests/_fixtures/server-child';
import type { ServerFixtures, WebBuildFixtures } from './server.domain';
import { provideWebDirectory } from './web-build';

const POSTGRES_START_TIMEOUT_MILLISECONDS = 120_000;
const SERVER_START_TIMEOUT_MILLISECONDS = 15_000;

export const test = base.extend<WebBuildFixtures, ServerFixtures>({
  isWebBuildCopied: [false, { option: true }],

  webDirectory: async ({ isWebBuildCopied }, use) => provideWebDirectory(isWebBuildCopied, use),

  context: async ({ context }, use) => {
    await use(context);
    await context.unrouteAll({ behavior: 'ignoreErrors' });
  },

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

  testImageStorage: [
    async ({ browser: _browser }, use) => {
      const testImageStorage = await startTestImageStorage();
      try {
        await use(testImageStorage);
      } finally {
        await testImageStorage.stop();
      }
    },
    { scope: 'worker', timeout: POSTGRES_START_TIMEOUT_MILLISECONDS },
  ],

  baseURL: async ({ testPostgres, testImageStorage, webDirectory }, use) => {
    const serverAddress = await findFreeServerAddress();
    const { baseUrl } = serverAddress;
    const serverEnv = createServerEnv(
      testPostgres.settings,
      testImageStorage.settings,
      serverAddress
    );
    const env = { ...serverEnv, WEB_DIRECTORY: webDirectory };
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
