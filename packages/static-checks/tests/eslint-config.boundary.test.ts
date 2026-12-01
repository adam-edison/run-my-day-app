import { join } from 'node:path';

import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';

const repositoryRoot = join(import.meta.dirname, '..', '..', '..');

async function listRuleIds(code: string, filePath: string): Promise<(string | null)[]> {
  const eslint = new ESLint({ cwd: repositoryRoot });
  const absoluteFilePath = join(repositoryRoot, filePath);
  const lintResults = await eslint.lintText(code, { filePath: absoluteFilePath });
  const messages = lintResults.flatMap(lintResult => lintResult.messages);
  return messages.map(message => message.ruleId);
}

describe('when a function call returns a promise without await', () => {
  it('reports no-floating-promises', async () => {
    const code = [
      'export function startSave(save: () => Promise<void>): void {',
      '  save();',
      '}',
      '',
    ].join('\n');

    const ruleIds = await listRuleIds(
      code,
      'packages/static-checks/tests/_fixtures/lint-sample.ts'
    );

    expect(ruleIds).toContain('@typescript-eslint/no-floating-promises');
  });
});
