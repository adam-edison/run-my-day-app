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

  describe('when a server service reads process.env', () => {
    it('reports no-restricted-properties', async () => {
      const code = 'export const port = process.env.PORT;\n';

      const ruleIds = await listRepositoryRuleIds(code, 'apps/server/src/health/health.service.ts');

      expect(ruleIds).toContain('no-restricted-properties');
    });
  });

  describe('when a server service imports varlock/env', () => {
    it('reports boundaries/dependencies', async () => {
      const code = "export { ENV } from 'varlock/env';\n";

      const ruleIds = await listRepositoryRuleIds(code, 'apps/server/src/health/health.service.ts');

      expect(ruleIds).toContain('boundaries/dependencies');
    });
  });

  describe('when a server service imports the core contract', () => {
    it('does not report boundaries/dependencies', async () => {
      const code = "export type { HealthReport } from '@run-my-day/core/contract';\n";

      const ruleIds = await listRepositoryRuleIds(code, 'apps/server/src/health/health.service.ts');

      expect(ruleIds).not.toContain('boundaries/dependencies');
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

  describe('when application code declares an interface outside a domain file', () => {
    it('reports require-types-in-domain-file', async () => {
      const code = 'export interface Setup { name: string }\n';

      const ruleIds = await listRepositoryRuleIds(
        code,
        'packages/static-checks/src/layer-files.ts'
      );

      expect(ruleIds).toContain('local/require-types-in-domain-file');
    });
  });

  describe('when a test fixture declares an interface', () => {
    it('accepts the interface', async () => {
      const code = 'export interface Setup { name: string }\n';
      const fixturePath = 'packages/static-checks/tests/_fixtures/lint-sample.ts';

      const ruleIds = await listRepositoryRuleIds(code, fixturePath);

      expect(ruleIds).not.toContain('local/require-types-in-domain-file');
    });
  });

  it.each(['server-origin.config.ts', 'server-origin.config.web.ts'])(
    'lints the client config file %s',
    async filename => {
      const eslint = new ESLint({ cwd: repositoryRoot });
      const clientConfig = join(repositoryRoot, 'apps/client/src/server-connection', filename);

      expect(await eslint.isPathIgnored(clientConfig)).toBe(false);
    }
  );

  describe('when git ignores a folder', () => {
    it('skips the folder', async () => {
      const eslint = new ESLint({ cwd: repositoryRoot });
      const worktreeFile = join(repositoryRoot, '.claude/worktrees/agent/apps/server/src/main.ts');

      const isIgnored = await eslint.isPathIgnored(worktreeFile);

      expect(isIgnored).toBe(true);
    });
  });
});
