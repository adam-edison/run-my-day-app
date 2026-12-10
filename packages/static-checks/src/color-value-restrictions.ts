import type { Linter } from 'eslint';

export const colorValueConfigs: Linter.Config[] = [
  {
    files: ['apps/client/src/**/*.{ts,tsx}'],
    ignores: ['apps/client/src/theme/**'],
    rules: {
      'local/no-color-values': 'error',
    },
  },
];
