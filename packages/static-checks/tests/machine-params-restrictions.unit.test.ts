import tseslint from 'typescript-eslint';
import { describe, expect, it } from 'vitest';

import { localPlugin } from '../src/eslint-rules/local-plugin';
import { machineConfigs } from '../src/machine-restrictions';
import { createFileMessageLister } from './_fixtures/lint-results';

const listMessages = createFileMessageLister([
  {
    files: ['**/*.ts'],
    languageOptions: { parser: tseslint.parser },
    plugins: { local: localPlugin },
  },
  ...machineConfigs,
]);

describe('no-machine-params', () => {
  it('reports identifier, literal, computed, and shorthand params properties', () => {
    const code =
      "run({ params: event, 'params': event, " +
      "['params']: event, [`params`]: event, " +
      'params });';
    const message = 'Give the piece the event it needs with assertEvent instead of passing params.';
    const messages = listMessages(code, 'packages/core/src/task/task.machine.ts');
    expect(messages).toEqual(Array<string>(5).fill(message));
  });
  it('allows other keys and params used as a value or a dynamic key', () => {
    const code = 'const params = event; run({ event: params, [params]: event });';
    const messages = listMessages(code, 'packages/core/src/task/task.machine.ts');
    expect(messages).toEqual([]);
  });
  it('allows params properties outside core machine files', () => {
    const code = 'run({ params: event });';
    const paths = [
      'packages/core/src/task/task.ts',
      'packages/core/tests/task.machine.ts',
      'apps/client/src/task/task.machine.ts',
    ];
    for (const path of paths) {
      const messages = listMessages(code, path);
      expect.soft(messages, path).toEqual([]);
    }
  });
});
