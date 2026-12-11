import { describe, expect, it } from 'vitest';

import { listRepositoryRuleIds } from './_fixtures/repository-lint';

describe('repository lint of a function stored in a variable', () => {
  describe('when a constant stores an arrow function', () => {
    it('rejects the arrow function', async () => {
      const code = 'const findId = (item: { id: string }) => item.id;\nfindId({ id: "a" });\n';

      const ruleIds = await listRepositoryRuleIds(
        code,
        'packages/static-checks/tests/_fixtures/lint-sample.ts'
      );

      expect(ruleIds).toContain('func-style');
    });
  });

  describe('when a constant stores a function expression', () => {
    it('rejects the function expression', async () => {
      const code =
        'const findId = function (item: { id: ' +
        'string }) {\n  return item.id;\n};\nfindId({ id: "a" });\n';

      const ruleIds = await listRepositoryRuleIds(
        code,
        'packages/static-checks/tests/_fixtures/lint-sample.ts'
      );

      expect(ruleIds).toContain('func-style');
    });
  });

  describe('when an exported constant stores an arrow function', () => {
    it('rejects the arrow function', async () => {
      const code = 'export const findId = (item: { id: string }) => item.id;\n';

      const ruleIds = await listRepositoryRuleIds(
        code,
        'packages/static-checks/tests/_fixtures/lint-sample.ts'
      );

      expect(ruleIds).toContain('func-style');
    });
  });

  describe('when a test file has a constant that stores an arrow function', () => {
    it('rejects the arrow function', async () => {
      const code = 'const findId = (item: { id: string }) => item.id;\nfindId({ id: "a" });\n';

      const ruleIds = await listRepositoryRuleIds(
        code,
        'packages/static-checks/tests/function-declarations.boundary.test.ts'
      );

      expect(ruleIds).toContain('func-style');
    });
  });

  describe('when a function is a declaration', () => {
    it('accepts the declaration', async () => {
      const code = 'export function findId(item: { id: string }) {\n  return item.id;\n}\n';

      const ruleIds = await listRepositoryRuleIds(
        code,
        'packages/static-checks/tests/_fixtures/lint-sample.ts'
      );

      expect(ruleIds).not.toContain('func-style');
    });
  });

  describe('when a callback is written directly in a call', () => {
    it('accepts the callback', async () => {
      const code = 'export const ids = [{ id: "a" }].map(item => item.id);\n';

      const ruleIds = await listRepositoryRuleIds(
        code,
        'packages/static-checks/tests/_fixtures/lint-sample.ts'
      );

      expect(ruleIds).not.toContain('func-style');
    });
  });

  describe('when a constant stores a value that comes from a call', () => {
    it('accepts the constant', async () => {
      const code = 'export const finder = createFinder();\n';
      const ruleIds = await listRepositoryRuleIds(
        code,
        'packages/static-checks/tests/_fixtures/lint-sample.ts'
      );

      expect(ruleIds).not.toContain('func-style');
    });
  });
});
