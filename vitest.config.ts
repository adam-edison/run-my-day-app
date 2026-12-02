import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    projects: [
      {
        test: {
          name: 'unit',
          globals: true,
          environment: 'node',
          include: ['**/*.unit.test.ts'],
          testTimeout: 1000,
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
    ],
  },
});
