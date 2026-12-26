import { dirname, join } from 'node:path';

import type { Harness } from '../../../harness/harness.domain';
import { runGit } from '../secret-scan-folders';
import { createFakeProgram } from '../secret-values/secret-value-check';
import { answerGitHub, createHarness } from './harness';
import { commitFile, createTicketRepository, pushTicketBranch } from './ticket-repository';

const NO_RUNS = { total_count: 0, workflow_runs: [] };

export async function createBranchWithTests(
  files: Record<string, string>
): Promise<{ harness: Harness; folder: string }> {
  const harness = await createHarness([]);
  answerGitHub(harness, { 'actions/runs': NO_RUNS });
  const repository = await createTicketRepository(harness);
  await commitFile(repository.folder, 'packages/core/tests/old.unit.test.ts', 'old');
  await commitFile(repository.folder, 'e2e/untouched.e2e.test.ts', 'untouched');
  runGit(repository.folder, ['push', '--quiet', 'origin', 'main']);
  const folder = await pushTicketBranch(repository, '38-scan', files);
  return { harness: await answerTests(harness, 'true'), folder };
}

export async function answerTests(harness: Harness, script: string): Promise<Harness> {
  const logPath = join(dirname(harness.repositoryFolder), 'checks.log');
  const path = await createFakeProgram('npm', `echo "$@" >> '${logPath}'\n${script}`);
  return { ...harness, npm: { ...harness.npm, path } };
}

export function makeRun(id: number, conclusion: string | null): object {
  const repository = { id: 1 };
  return { id, name: 'Pull request', conclusion, repository, head_repository: repository };
}
