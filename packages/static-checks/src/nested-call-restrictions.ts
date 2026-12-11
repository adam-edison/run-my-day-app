import type { Linter } from 'eslint';

export const nestedCallConfigs: Linter.Config[] = [
  {
    files: ['apps/*/src/**/*.{ts,tsx}', 'packages/*/src/**/*.{ts,tsx}'],
    ignores: ['**/*.schema.ts', '**/*.contract.ts', '**/*.container.ts'],
    rules: {
      'local/no-nested-calls': 'error',
    },
  },
];
