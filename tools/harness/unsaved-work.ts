import { listGitLines, listUnsavedFiles, listWorktrees, runGit } from './git-folder';
import type { Harness, HeldTicket } from './harness.domain';
import { toCloneFolder } from './stream-clones';
import { readTicketNumber } from './ticket-branch.domain';

const LOCAL_BRANCHES = ['for-each-ref', '--format=%(refname:lstrip=2)', 'refs/heads'];

export async function listUnsavedWork(
  harness: Harness,
  { stream, ticketNumber }: HeldTicket
): Promise<string[]> {
  const cloneFolder = toCloneFolder(harness, stream);
  await runGit(harness, cloneFolder, ['fetch', '--quiet', '--prune', 'origin']);
  const branches = await listGitLines(harness, cloneFolder, LOCAL_BRANCHES);
  const ticketBranches = branches.filter(branch => readTicketNumber(branch) === ticketNumber);
  const worktrees = await listWorktrees(harness, cloneFolder);
  const folders = worktrees.filter(
    ({ branch }, index) => index === 0 || (branch !== undefined && ticketBranches.includes(branch))
  );
  const commits = await listGitLines(harness, cloneFolder, [
    'log',
    '--format=Commit %h: %s',
    'HEAD',
    ...ticketBranches,
    '--not',
    '--remotes',
  ]);
  const files = folders.map(async ({ folder }) => {
    const unsaved = await listUnsavedFiles(harness, folder);
    return unsaved.map(file => `File ${folder}/${file}`);
  });
  const fileLines = await Promise.all(files);
  return [...commits, ...fileLines.flat()];
}
