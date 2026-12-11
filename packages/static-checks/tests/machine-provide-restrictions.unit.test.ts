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

describe('no-machine-provide', () => {
  it('reports dot, bracket, and optional method calls in core machines', () => {
    const examples = [
      'machine.provide({});',
      "machine['provide']({});",
      'machine[`provide`]({});',
      'machine?.provide?.({});',
    ];
    const message =
      'Build the machine in one factory with its real ports ' +
      'instead of providing implementations later.';
    for (const code of examples) {
      const messages = listMessages(code, 'packages/core/src/task/task.machine.ts');
      expect.soft(messages, code).toEqual([message]);
    }
  });
  it('allows other calls, a property read, and a dynamically selected method', () => {
    const code = 'createMachine({}); provide({}); machine.provide; machine[provide]({});';
    const messages = listMessages(code, 'packages/core/src/task/task.machine.ts');
    expect(messages).toEqual([]);
  });
  it('allows provide calls outside core machine files', () => {
    const code = 'machine.provide({});';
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
