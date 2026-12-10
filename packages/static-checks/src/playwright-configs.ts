import type { Linter } from 'eslint';
import playwright from 'eslint-plugin-playwright';

export const playwrightConfigs: Linter.Config[] = [
  {
    files: ['e2e/**/*.e2e.test.ts'],
    plugins: { playwright },
    rules: {
      'playwright/missing-playwright-await': 'error',
      'playwright/no-focused-test': 'error',
      'playwright/valid-expect': 'error',
    },
  },
];
