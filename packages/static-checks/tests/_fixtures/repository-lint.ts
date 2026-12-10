import { join } from 'node:path';

import { ESLint } from 'eslint';

export const repositoryRoot = join(import.meta.dirname, '..', '..', '..', '..');

export async function listRepositoryRuleIds(
  code: string,
  filePath: string
): Promise<(string | null)[]> {
  const eslint = new ESLint({ cwd: repositoryRoot });
  const absoluteFilePath = join(repositoryRoot, filePath);
  const lintResults = await eslint.lintText(code, { filePath: absoluteFilePath });
  const messages = lintResults.flatMap(lintResult => lintResult.messages);
  return messages.map(message => message.ruleId);
}
