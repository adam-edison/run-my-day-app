import { existsSync } from 'node:fs';

import { readTicketNumber } from '../github/ticket-branch.domain';
import {
  listGitLines,
  listUnsavedFiles,
  listWorktrees,
  LOCAL_BRANCHES,
  runGit,
} from './git-folder';
import type { Harness, HeldTicket } from './harness.domain';
import { toCloneFolder } from './stream-clones';

export async function listUnsavedWork(
  harness: Harness,
  { stream, ticketNumber }: HeldTicket
): Promise<string[]> {
  const cloneFolder = toCloneFolder(harness, stream);

  if (!existsSync(cloneFolder)) {
    return [];
  }

  await runGit(harness, cloneFolder, ['fetch', '--quiet', '--prune', 'origin']);
  const branches = await listGitLines(harness, cloneFolder, LOCAL_BRANCHES);
  const ticketBranches = branches.filter(branch => readTicketNumber(branch) === ticketNumber);
  const worktrees = await listWorktrees(harness, cloneFolder);
  const checkedWorktrees = worktrees.filter(
    ({ branch }, index) => index === 0 || branch === undefined || ticketBranches.includes(branch)
  );
  const commits = checkedWorktrees.flatMap(({ commit }) => commit ?? []);
  const logArgs = ['log', '--format=Commit %h: %s', ...commits, ...ticketBranches];
  const commitLines = await listGitLines(harness, cloneFolder, [...logArgs, '--not', '--remotes']);
  const files = checkedWorktrees.map(async ({ folder }) => {
    const unsaved = await listUnsavedFiles(harness, folder);
    return unsaved.map(file => `File ${folder}/${file}`);
  });
  const fileLines = await Promise.all(files);
  return [...commitLines, ...fileLines.flat()];
}
