import eslint from '@eslint/js';
import prettier from 'eslint-config-prettier';
import reactHooks from 'eslint-plugin-react-hooks';
import { resolve } from 'node:path';

import { defineConfig, includeIgnoreFile } from 'eslint/config';
import tseslint from 'typescript-eslint';

import { colorValueConfigs } from './color-value-restrictions';
import { localPlugin } from './eslint-rules/local-plugin';
import { functionConfigs } from './function-restrictions';
import { layerBoundaryConfigs } from './layer-boundaries';
import { layerClassConfigs } from './layer-classes';
import { layerFileConfigs } from './layer-files';
import { longStringLineConfigs } from './long-string-line-restrictions';
import { machineConfigs } from './machine-restrictions';
import { memberOrderingConfigs } from './member-ordering';
import { nestedCallConfigs } from './nested-call-restrictions';
import { nestedFunctionDeclarationConfigs } from './nested-function-declaration-restrictions';
import { wrappedStringConfigs } from './wrapped-string-restrictions';
import { switchConfigs } from './switch-restrictions';
import { playwrightConfigs } from './playwright-configs';
import { settingsRestrictionConfigs } from './settings-restrictions';

const gitIgnorePath = resolve(import.meta.dirname, '..', '..', '..', '.gitignore');
const gitIgnoreConfig = includeIgnoreFile(gitIgnorePath);

const projectConfigs = defineConfig(
  {
    files: ['**/*.{js,cjs,mjs,ts,tsx}'],
    extends: [eslint.configs.recommended, tseslint.configs.recommended],
  },
  {
    files: ['**/*.tsx'],
    ...reactHooks.configs.flat.recommended,
  },
  {
    files: ['.agents/skills/**/*.js'],
    languageOptions: {
      globals: {
        document: 'readonly',
        localStorage: 'readonly',
        fetch: 'readonly',
        ResizeObserver: 'readonly',
        navigator: 'readonly',
        setTimeout: 'readonly',
      },
    },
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
      '@typescript-eslint/no-deprecated': 'error',
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
      '@typescript-eslint/no-explicit-any': 'error',
      'no-console': 'error',
      'func-style': ['error', 'declaration', { allowArrowFunctions: false }],
      'max-depth': ['error', 2],
      'no-lonely-if': 'error',
      'no-else-return': 'error',
      complexity: ['error', 10],
      'max-params': ['error', 3],
      'max-lines': ['error', { max: 200, skipBlankLines: true, skipComments: true }],
      'id-denylist': ['error', 'e', 'err', 'cb', 'fn', 'req', 'res'],
      'local/no-comments': 'error',
      'local/private-functions-below-exports': 'error',
      'local/require-assert-function-name': 'error',
      'local/require-boolean-function-name': 'error',
      'local/require-literal-log-message': 'error',
    },
  },
  {
    files: ['apps/*/src/**/*.{ts,tsx}', 'packages/*/src/**/*.{ts,tsx}'],
    rules: {
      'local/require-types-in-domain-file': 'error',
    },
  },
  ...layerBoundaryConfigs,
  ...layerClassConfigs,
  ...layerFileConfigs,
  ...colorValueConfigs,
  ...nestedCallConfigs,
  ...switchConfigs,
  ...machineConfigs,
  ...memberOrderingConfigs,
  ...playwrightConfigs,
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
    },
  },
  ...settingsRestrictionConfigs,
  {
    files: ['**/*.test.{ts,tsx}', '**/tests/**'],
    rules: {
      'local/no-code-in-describe-body': 'error',
      'local/no-comments': ['error', { allowInTestBodies: true }],
    },
  },
  {
    files: ['**/*.test.{ts,tsx}'],
    rules: {
      'local/no-helpers-in-test-files': 'error',
    },
  },
  prettier
);

export default defineConfig(
  gitIgnoreConfig,
  {
    ignores: ['apps/server/settings.d.ts'],
  },
  {
    files: ['**/*'],
    ignores: [
      '**/*.config.{js,cjs,mjs,ts,cts,mts}',
      '!apps/server/src/**/*.config.ts',
      '!apps/client/src/**/*.config.ts',
    ],
    extends: projectConfigs,
  },
  ...functionConfigs,
  ...nestedFunctionDeclarationConfigs,
  ...wrappedStringConfigs,
  ...longStringLineConfigs
);
