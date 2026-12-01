import type { Linter } from 'eslint';

const repositoryTestMessage = 'A repository test calls repository methods only.';

const drizzleImport = {
  regex: '^drizzle-orm',
  message: repositoryTestMessage,
};

const databaseImport = {
  regex: '/src/database/(?!database\\.client$)',
  message: repositoryTestMessage,
};

const databaseProperty = {
  property: 'database',
  message: repositoryTestMessage,
};

export const repositoryTestConfigs: Linter.Config[] = [
  {
    files: ['apps/server/tests/**/*.repository.boundary.test.ts'],
    rules: {
      'no-restricted-imports': ['error', { patterns: [drizzleImport, databaseImport] }],
      'no-restricted-properties': ['error', databaseProperty],
    },
  },
];
