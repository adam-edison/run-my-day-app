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
          name: 'boundary',
          globals: true,
          environment: 'node',
          include: ['**/*.boundary.test.ts'],
          testTimeout: 5000,
        },
      },
    ],
  },
});
