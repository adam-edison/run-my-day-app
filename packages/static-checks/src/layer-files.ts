import type { Linter } from 'eslint';

export const serverFileSuffixes = [
  'controller',
  'service',
  'repository',
  'client',
  'middleware',
  'router',
  'domain',
  'error',
  'schema',
  'request',
  'config',
  'container',
  'script',
  'hook',
];

export const layerFileConfigs: Linter.Config[] = [
  {
    files: ['apps/server/src/**/*.ts'],
    rules: {
      'local/require-layer-file-suffix': ['error', { suffixes: serverFileSuffixes }],
    },
  },
  {
    files: ['apps/server/bin/**/*.ts'],
    rules: {
      'local/require-layer-file-suffix': ['error', { suffixes: ['script'] }],
    },
  },
  {
    files: ['apps/server/src/**/*.ts'],
    ignores: ['apps/server/src/**/*.error.ts'],
    rules: {
      'local/require-error-file': 'error',
    },
  },
];
