import { join } from 'node:path';

import dedent from 'dedent';
import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';

import { listRepositoryRuleIds, repositoryRoot } from './_fixtures/repository-lint';

describe('repository ESLint config', () => {
  describe('when a function call returns a promise without await', () => {
    it('reports no-floating-promises', async () => {
      const code = dedent`
        export function startSave(save: () => Promise<void>): void {
          save();
        }
      `;

      const ruleIds = await listRepositoryRuleIds(
        code,
        'packages/static-checks/tests/_fixtures/lint-sample.ts'
      );

      expect(ruleIds).toContain('@typescript-eslint/no-floating-promises');
    });
  });

  describe('when a test file declares a helper function', () => {
    it('reports no-helpers-in-test-files', async () => {
      const code = 'export function createTask(): object {\n  return {};\n}\n';
      const testFilePath = 'packages/static-checks/tests/eslint-config.boundary.test.ts';
      const ruleIds = await listRepositoryRuleIds(code, testFilePath);
      expect(ruleIds).toContain('local/no-helpers-in-test-files');
    });
  });

  describe('when git ignores a folder', () => {
    it('skips the folder', async () => {
      const eslint = new ESLint({ cwd: repositoryRoot });
      const worktreeFile = join(repositoryRoot, '.claude/worktrees/agent/apps/server/src/main.ts');
      const isIgnored = await eslint.isPathIgnored(worktreeFile);
      expect(isIgnored).toBe(true);
    });
  });
});
