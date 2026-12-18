import { configDefaults, defineConfig } from 'vitest/config';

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
          exclude: EXCLUDED_PATHS,
          testTimeout: 1000,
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
          testTimeout: 5000,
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
