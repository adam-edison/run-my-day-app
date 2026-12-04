import { defineConfig } from 'vitest/config';

const RETRY_ONCE_AFTER_TIMEOUT = { count: 1, condition: /Test timed out/ };

export default defineConfig({
  test: {
    fileParallelism: !process.env.CI,
    projects: [
      {
        test: {
          name: 'unit',
          globals: true,
          environment: 'node',
          include: ['**/*.unit.test.ts'],
          testTimeout: 1000,
          retry: RETRY_ONCE_AFTER_TIMEOUT,
        },
      },
      {
        test: {
          name: 'api',
          globals: true,
          environment: 'node',
          include: ['**/*.api.test.ts'],
          testTimeout: 1000,
        },
      },
      {
        test: {
          name: 'boundary',
          globals: true,
          environment: 'node',
          include: ['**/*.boundary.test.ts'],
          globalSetup: ['apps/server/tests/_fixtures/database/postgres-global-setup.ts'],
          testTimeout: 5000,
        },
      },
      {
        test: {
          name: 'self-hosting',
          globals: true,
          environment: 'node',
          include: ['self-hosting/tests/**/*.manual.test.ts'],
          testTimeout: 180_000,
          hookTimeout: 600_000,
        },
      },
    ],
  },
});
