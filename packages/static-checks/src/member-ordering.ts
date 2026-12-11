import type { Linter } from 'eslint';

const memberOrder = [
  ['signature', 'field', 'accessor', 'static-initialization'],
  'constructor',
  ['public-method', 'public-get', 'public-set'],
  ['protected-method', 'protected-get', 'protected-set'],
  [
    'private-method',
    'private-get',
    'private-set',
    '#private-method',
    '#private-get',
    '#private-set',
  ],
];

export const memberOrderingConfigs: Linter.Config[] = [
  {
    files: [
      'apps/*/src/**/*.{ts,tsx}',
      'packages/*/src/**/*.{ts,tsx}',
      '**/tests/**/*.{ts,tsx}',
      '**/*.test.{ts,tsx}',
      'e2e/**/*.{ts,tsx}',
    ],
    rules: {
      '@typescript-eslint/member-ordering': [
        'error',
        {
          classes: memberOrder,
          classExpressions: memberOrder,
          default: 'never',
        },
      ],
    },
  },
];
