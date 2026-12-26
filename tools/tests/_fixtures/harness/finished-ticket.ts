import { appendFile } from 'node:fs/promises';
import { join } from 'node:path';

import type { Harness } from '../../../harness/harness.domain';
import { makeIssue } from '../github/answers';
import { runGit } from '../secret-scan-folders';
import { startWithTicketBranch } from './hand-tests';
import { answerGitHub } from './harness';
import { commitFile } from './ticket-repository';

const BRANCH = '38-scan-folders';
const AUTHOR_ARGS = [
  ...['-c', 'user.name=Test'],
  ...['-c', 'user.email=test@example.com'],
  ...['-c', 'commit.gpgSign=false'],
];

interface FinishedTicket {
  harness: Harness;
  cloneFolder: string;
  worktree: string;
}

export async function startWithMergedTicket(
  titles?: Record<number, string>
): Promise<FinishedTicket> {
  const { harness, folder } = await startWithTicketBranch(titles);
  const worktree = join(folder, '.claude/worktrees', BRANCH);
  await appendFile(join(folder, '.git/info/exclude'), '.claude/worktrees/\n');
  runGit(folder, ['switch', '--quiet', 'main']);
  runGit(folder, ['worktree', 'add', '--quiet', worktree, BRANCH]);
  await commitFile(worktree, 'scan.ts', 'scan');
  runGit(worktree, ['push', '--quiet', 'origin', BRANCH]);
  const mergeArgs = ['merge', '--quiet', '--no-ff', '--no-edit', BRANCH];
  runGit(harness.repositoryFolder, [...AUTHOR_ARGS, ...mergeArgs]);
  answerGitHub(harness, { 'issues/38': makeIssue(38, { state: 'closed' }) });
  return { harness, cloneFolder: folder, worktree };
}
