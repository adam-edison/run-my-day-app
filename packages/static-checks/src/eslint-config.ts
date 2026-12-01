/* eslint-disable @typescript-eslint/no-magic-numbers -- rule limits are clearest as plain numbers */
import eslint from '@eslint/js';
import prettier from 'eslint-config-prettier';
import reactHooks from 'eslint-plugin-react-hooks';
import vitest from '@vitest/eslint-plugin';
import { defineConfig } from 'eslint/config';
import tseslint from 'typescript-eslint';

import { colorValueConfigs } from './color-value-restrictions';
import { localPlugin } from './eslint-rules/local-plugin';
import { functionNameConvention } from './function-names';
import { layerBoundaryConfigs } from './layer-boundaries';
import { layerClassConfigs } from './layer-classes';
import { playwrightConfigs } from './playwright-configs';
import { repositoryTestConfigs } from './repository-test-restrictions';
import { requestParsingRestrictions, sourceRestrictions } from './syntax-restrictions';
import { testFolderConfigs } from './test-folder-configs';

const maxTestTitleLength = 40;

const testTitleLengthPattern = [
  `^.{${maxTestTitleLength + 1},}$`,
  `A test title has at most ${maxTestTitleLength} characters`,
];

export default defineConfig(
  {
    files: ['**/*.{js,cjs,mjs,ts,tsx}'],
    extends: [eslint.configs.recommended, tseslint.configs.recommended],
  },
  {
    files: ['**/*.tsx'],
    ...reactHooks.configs.flat.recommended,
  },
  {
    files: ['**/*.{ts,tsx}'],
    languageOptions: {
      parserOptions: { projectService: true },
    },
    plugins: {
      local: localPlugin,
    },
    rules: {
      '@typescript-eslint/no-floating-promises': 'error',
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
      '@typescript-eslint/no-explicit-any': 'error',
      'no-console': 'error',
      'max-depth': ['error', 2],
      'no-lonely-if': 'error',
      'no-else-return': 'error',
      complexity: ['error', 10],
      'max-params': ['error', 3],
      'max-lines-per-function': ['error', { max: 20, skipBlankLines: true, skipComments: true }],
      'max-lines': ['error', { max: 200, skipBlankLines: true, skipComments: true }],
      'max-nested-callbacks': ['error', 3],
      'id-denylist': ['error', 'e', 'err', 'cb', 'fn', 'req', 'res'],
      '@typescript-eslint/no-magic-numbers': ['error', { ignore: [0, 1, -1] }],
      'local/no-abbreviated-units': 'error',
      'local/no-record-or-row-type-names': 'error',
      'local/no-without-type-names': 'error',
      'local/no-vague-name-nouns': 'error',
      'local/no-blank-lines-in-short-functions': 'error',
      'local/require-destructured-params': 'error',
      'local/no-comments': 'error',
      'local/private-functions-below-exports': 'error',
      'local/require-boolean-function-name': 'error',
      'local/require-literal-log-message': 'error',
      '@typescript-eslint/naming-convention': ['error', ...functionNameConvention],
      'no-restricted-syntax': ['error', ...sourceRestrictions],
    },
  },
  ...layerBoundaryConfigs,
  ...layerClassConfigs,
  ...colorValueConfigs,
  {
    files: [
      'apps/server/src/**/*.ts',
      'packages/core/src/**/*.ts',
      'packages/static-checks/src/**/*.ts',
    ],
    rules: {
      'local/no-empty-returns': 'error',
    },
  },
  {
    files: ['apps/server/src/**/*.middleware.ts'],
    rules: {
      'max-params': 'off',
      'local/require-destructured-params': 'off',
    },
  },
  {
    files: ['apps/server/src/**/*.controller.ts', 'apps/server/src/**/*.middleware.ts'],
    rules: {
      'no-restricted-syntax': ['error', ...sourceRestrictions, ...requestParsingRestrictions],
    },
  },
  {
    files: ['**/*.test.{ts,tsx}', '**/tests/**'],
    plugins: {
      vitest,
    },
    rules: {
      'vitest/max-expects': ['error', { max: 1 }],
      'vitest/max-nested-describe': ['error', { max: 2 }],
      'vitest/valid-title': [
        'error',
        { mustNotMatch: { it: testTitleLengthPattern, test: testTitleLengthPattern } },
      ],
      'max-lines-per-function': 'off',
      'max-nested-callbacks': ['error', 4],
      '@typescript-eslint/no-magic-numbers': 'off',
      'local/max-lines-per-test': ['error', 30],
      'local/no-code-in-describe-body': 'error',
      'local/no-comments': ['error', { allowInTestBodies: true }],
      'local/require-describe-condition': 'error',
      'local/no-restricted-test-syntax': 'error',
    },
  },
  ...repositoryTestConfigs,
  ...testFolderConfigs,
  ...playwrightConfigs,
  {
    ignores: [
      'node_modules/**',
      '**/dist/**',
      'coverage/**',
      'apps/app/android/**',
      'apps/app/ios/**',
      'apps/app/.expo/**',
      '**/*.config.{js,cjs,mjs,ts,cts,mts}',
    ],
  },
  prettier
);
