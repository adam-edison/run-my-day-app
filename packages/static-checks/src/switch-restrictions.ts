import type { Linter } from 'eslint';

export const switchConfigs: Linter.Config[] = [
  {
    files: ['**/*.{ts,tsx}'],
    rules: {
      'local/no-switch': 'error',
    },
  },
];
