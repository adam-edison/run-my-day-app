import type { Linter } from 'eslint';

export const machineConfigs: Linter.Config[] = [
  {
    files: ['packages/core/src/**/*.machine.ts'],
    rules: {
      'local/no-machine-provide': 'error',
      'local/no-machine-params': 'error',
    },
  },
];
