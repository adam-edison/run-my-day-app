import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';

import type { Harness } from '../../../harness/harness.domain';
import { commitAllFiles, runGit } from '../secret-scan-folders';

const IGNORED_FOLDERS = '/.claude/worktrees/\nnode_modules/\n/working-files/\n/.harness/\n';

export interface TicketRepository {
  folder: string;
  gitHubFolder: string;
}

export async function createTicketRepository(harness: Harness): Promise<TicketRepository> {
  const parentFolder = dirname(harness.repositoryFolder);
  const gitHubFolder = join(parentFolder, 'github.git');
  const folder = join(parentFolder, 'ticket-clone');
  runGit(parentFolder, ['init', '--quiet', '--bare', '--initial-branch=main', gitHubFolder]);
  runGit(parentFolder, ['init', '--quiet', '--initial-branch=main', folder]);
  runGit(folder, ['remote', 'add', 'origin', gitHubFolder]);
  runGit(folder, ['config', 'user.name', 'Test']);
  runGit(folder, ['config', 'user.email', 'test@example.com']);
  runGit(folder, ['config', 'commit.gpgSign', 'false']);
  await commitFile(folder, '.gitignore', IGNORED_FOLDERS);
  runGit(folder, ['push', '--quiet', '--set-upstream', 'origin', 'main']);
  return { folder: runGit(folder, ['rev-parse', '--show-toplevel']).trim(), gitHubFolder };
}

export async function commitFile(folder: string, path: string, text: string): Promise<void> {
  const filePath = join(folder, path);
  await mkdir(dirname(filePath), { recursive: true });
  await writeFile(filePath, text);
  commitAllFiles(folder);
}

export async function pushTicketBranch(
  { folder }: TicketRepository,
  branch: string,
  files: Record<string, string>
): Promise<string> {
  const worktreeFolder = join(folder, '.claude/worktrees', branch);
  runGit(folder, ['worktree', 'add', '--quiet', '-b', branch, worktreeFolder, 'main']);

  for (const [path, text] of Object.entries(files)) {
    await commitFile(worktreeFolder, path, text);
  }

  runGit(worktreeFolder, ['push', '--quiet', '--set-upstream', 'origin', branch]);
  return worktreeFolder;
}

export function mergeIntoMain({ folder }: TicketRepository, branch: string): void {
  runGit(folder, ['merge', '--quiet', '--no-ff', '--no-edit', branch]);
  runGit(folder, ['push', '--quiet', 'origin', 'main']);
}

export function listBranches(folder: string): string[] {
  const listArgs = ['for-each-ref', '--format=%(refname:short)', 'refs/heads'];
  return runGit(folder, listArgs).trim().split('\n');
}
