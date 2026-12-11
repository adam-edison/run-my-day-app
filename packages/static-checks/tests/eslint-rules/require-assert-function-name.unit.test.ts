import { describe, expect, it } from 'vitest';

import { createLocalRuleMessageLister } from '../_fixtures/lint-results';

const listAssertNameMessages = createLocalRuleMessageLister('require-assert-function-name');

describe('local/require-assert-function-name', () => {
  describe('when a function with an asserts return type has a name that does not start with assert', () => {
    it('reports each function', () => {
      const message =
        'A function with an asserts return type must have a name that starts with assert.';
      const codes = [
        'function checkUnauthorizedError(error: unknown): asserts error is Error {}\n',
        'function checkReady(value: unknown): asserts value {}\n',
        'function checkReady(value: unknown): asserts value;\n',
        'declare function checkReady(value: unknown): asserts value;\n',
        'class Guard { checkReady(value: unknown): asserts value {} }\n',
        'class Guard { static checkReady(value: unknown): asserts value {} }\n',
        'class Guard { checkReady = (value: unknown): asserts value => {}; }\n',
        'const checkReady = (value: unknown): asserts value => {};\n',
        'const checkReady = function (value: unknown): asserts value {};\n',
        'const guard = { checkReady(value: unknown): asserts value {} };\n',
        'const guard = { checkReady: (value: unknown): asserts value => {} };\n',
        'interface Guard { checkReady(value: unknown): asserts value; }\n',
        'interface Guard { checkReady: (value: unknown) => asserts value; }\n',
        'type Guard = { checkReady: (value: unknown) => asserts value };\n',
        'function assertionReady(value: unknown): asserts value {}\n',
      ];

      for (const code of codes) {
        const messages = listAssertNameMessages(code);

        expect.soft(messages, code).toEqual([message]);
      }
    });
  });

  describe('when the name starts with assert', () => {
    it('reports nothing', () => {
      const codes = [
        'function assertTaskIdConflictError(error: unknown): asserts error is Error {}\n',
        'function assert(value: unknown): asserts value {}\n',
        'class Guard { assertReady(value: unknown): asserts value {} }\n',
        'const assertReady = (value: unknown): asserts value => {};\n',
        'interface Guard { assertReady: (value: unknown) => asserts value; }\n',
      ];

      for (const code of codes) {
        const messages = listAssertNameMessages(code);

        expect.soft(messages, code).toEqual([]);
      }
    });
  });

  describe('when a function has another return type', () => {
    it('reports nothing', () => {
      const codes = [
        'function checkReady(value: unknown): value is string { return true; }\n',
        'function checkReady(value: unknown): void {}\n',
        'function checkReady(value: unknown) { throw new Error("not ready"); }\n',
        'const checkReady = (value: unknown): boolean => true;\n',
      ];

      for (const code of codes) {
        const messages = listAssertNameMessages(code);

        expect.soft(messages, code).toEqual([]);
      }
    });
  });
});
