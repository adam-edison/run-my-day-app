import type { Linter } from 'eslint';
import tseslint from 'typescript-eslint';

import { localPlugin } from './eslint-rules/local-plugin';

export const functionConfigs: Linter.Config[] = [
  {
    files: ['**/*.{ts,tsx,mts,cts}'],
    languageOptions: { parser: tseslint.parser },
    plugins: { local: localPlugin },
    rules: {
      'local/no-blank-lines-in-short-functions': 'error',
      'local/no-immediate-return-of-variable': 'error',
    },
  },
];
