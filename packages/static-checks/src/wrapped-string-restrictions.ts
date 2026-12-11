import type { Linter } from 'eslint';
import tseslint from 'typescript-eslint';

import { localPlugin } from './eslint-rules/local-plugin';

export const wrappedStringConfigs: Linter.Config[] = [
  {
    files: ['**/*.{ts,tsx,mts,cts}'],
    languageOptions: { parser: tseslint.parser },
    plugins: { local: localPlugin },
    rules: {
      'local/no-wrapped-string-values': 'error',
    },
  },
];
