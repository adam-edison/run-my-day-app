import tseslint from 'typescript-eslint';

import { localPlugin } from '../../src/eslint-rules/local-plugin';
import { createFileMessageLister } from './lint-results';

export const listTypeLocationMessages = createFileMessageLister([
  {
    files: ['**/*.{ts,tsx}'],
    languageOptions: { parser: tseslint.parser },
    plugins: { local: localPlugin },
    rules: { 'local/require-types-in-domain-file': 'error' },
  },
]);
