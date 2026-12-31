import { configDefaults, defineConfig } from 'vitest/config';

const TEST_TIMEOUT_MILLISECONDS = 20_000;
const RETRY_ONCE_AFTER_TIMEOUT = { count: 1, condition: /Test timed out/ };
const EXCLUDED_PATHS = [...configDefaults.exclude, '.claude/worktrees/**'];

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
          exclude: EXCLUDED_PATHS,
          testTimeout: TEST_TIMEOUT_MILLISECONDS,
          retry: RETRY_ONCE_AFTER_TIMEOUT,
        },
      },
      {
        test: {
          name: 'api',
          globals: true,
          environment: 'node',
          include: ['**/*.api.test.ts'],
          exclude: EXCLUDED_PATHS,
          testTimeout: TEST_TIMEOUT_MILLISECONDS,
          retry: RETRY_ONCE_AFTER_TIMEOUT,
        },
      },
      {
        test: {
          name: 'boundary',
          globals: true,
          environment: 'node',
          include: ['**/*.boundary.test.ts'],
          exclude: EXCLUDED_PATHS,
          globalSetup: [
            'apps/server/tests/_fixtures/database/postgres-global-setup.ts',
            'apps/server/tests/_fixtures/image-storage/image-storage-global-setup.ts',
          ],
          testTimeout: TEST_TIMEOUT_MILLISECONDS,
        },
      },
      {
        test: {
          name: 'self-hosting',
          environment: 'node',
          include: ['self-hosting/tests/**/*.e2e.test.ts'],
          testTimeout: 180_000,
          hookTimeout: 600_000,
        },
      },
    ],
  },
});
