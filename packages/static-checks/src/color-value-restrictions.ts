import type { Linter } from 'eslint';

export const colorValueConfigs: Linter.Config[] = [
  {
    files: ['apps/app/src/**/*.{ts,tsx}'],
    ignores: ['apps/app/src/theme/**'],
    rules: {
      'local/no-color-values': 'error',
    },
  },
];
