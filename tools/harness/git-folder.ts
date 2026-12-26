import { existsSync } from 'node:fs';

import type { Harness } from './harness.domain';
import { runOutsideProgram } from './outside-program';

const FILE_NAME_START = 3;
const MISSING_FILE_START = ' D ';

export const LOCAL_BRANCHES = ['for-each-ref', '--format=%(refname:lstrip=2)', 'refs/heads'];

export interface Worktree {
  folder: string;
  commit: string | undefined;
  branch: string | undefined;
  isLocked: boolean;
}

export async function runGit(harness: Harness, folder: string, gitArgs: string[]): Promise<string> {
  const output = await runOutsideProgram(harness.git, ['-C', folder, ...gitArgs]);
  return output.trimEnd();
}

export async function listGitLines(
  harness: Harness,
  folder: string,
  gitArgs: string[]
): Promise<string[]> {
  const output = await runGit(harness, folder, gitArgs);
  return output.split('\n').filter(line => line !== '');
}

export async function listUncommittedFiles(harness: Harness, folder: string): Promise<string[]> {
  const lines = await listGitLines(harness, folder, ['status', '--porcelain']);
  return lines.map(line => line.slice(FILE_NAME_START));
}

export async function listUnsavedFiles(harness: Harness, folder: string): Promise<string[]> {
  if (!existsSync(folder)) {
    return [];
  }

  const lines = await listGitLines(harness, folder, ['status', '--porcelain']);
  const unsaved = lines.filter(line => !line.startsWith(MISSING_FILE_START));
  return unsaved.map(line => line.slice(FILE_NAME_START));
}

export async function listWorktrees(harness: Harness, folder: string): Promise<Worktree[]> {
  const output = await runGit(harness, folder, ['worktree', 'list', '--porcelain']);
  return output.split('\n\n').map(text => ({
    folder: /^worktree (.+)$/m.exec(text)?.[1] ?? '',
    commit: /^HEAD (.+)$/m.exec(text)?.[1],
    branch: /^branch refs\/heads\/(.+)$/m.exec(text)?.[1],
    isLocked: /^locked/m.test(text),
  }));
}

export async function findMainFolder(harness: Harness, folder: string): Promise<string> {
  const [mainWorktree] = await listWorktrees(harness, folder);
  return mainWorktree?.folder ?? folder;
}
