import { describe, expect, it } from 'vitest';

import { nestedFunctionDeclarationConfigs } from '../src/nested-function-declaration-restrictions';
import { createFileMessageLister } from './_fixtures/lint-results';

const listNestedFunctionDeclarationMessages = createFileMessageLister(
  nestedFunctionDeclarationConfigs
);

describe('nestedFunctionDeclarationConfigs', () => {
  it.each([
    {
      location: 'a function',
      code: 'function outer() { function inner() {} }',
      file: 'apps/client/src/task/task.config.ts',
    },
    {
      location: 'a class method',
      code: 'class Task { run() { function inner() {} } }',
      file: 'apps/client/tests/_fixtures/tasks.ts',
    },
    {
      location: 'a test callback',
      code: "it('runs', () => { function inner() {} });",
      file: 'apps/client/tests/task.unit.test.ts',
    },
  ])('reports a declaration inside $location', ({ code, file }) => {
    const messages = listNestedFunctionDeclarationMessages(code, file);

    expect(messages).toEqual([
      'Move this function out: make it a private method or a module-level function, ' +
        'and pass it what it needs.',
    ]);
  });

  it.each([
    { location: 'a module-level function', code: 'function run() {}' },
    { location: 'an inline arrow callback', code: 'setTimeout(() => run());' },
    { location: 'an inline function expression', code: 'setTimeout(function run() {});' },
    { location: 'an object method', code: 'function outer() { return { run() {} }; }' },
  ])('allows $location', ({ code }) => {
    const messages = listNestedFunctionDeclarationMessages(code, 'apps/client/src/task/task.ts');

    expect(messages).toEqual([]);
  });
});
