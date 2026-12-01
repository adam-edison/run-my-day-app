import type { Linter } from 'eslint';

const e2eTestConfig: Linter.Config = {
  files: ['e2e/**'],
  rules: {
    'vitest/max-expects': 'off',
  },
};

export const testFolderConfigs: Linter.Config[] = [e2eTestConfig];
