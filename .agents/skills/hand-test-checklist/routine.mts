import { existsSync, readdirSync } from 'node:fs';
import { readJson, type Places, type TicketPullRequest } from './hand-tests.mts';

export interface RoutinePullRequest extends TicketPullRequest {
  title: string;
  url: string;
  headRefOid: string;
}

export interface CopyStart {
  worktree: string;
  port: number;
  logFile: string;
}

export interface Tools {
  run: (command: string, commandArguments: string[], folder: string) => Promise<string>;
  stopCopy: (pid: number) => Promise<void>;
  startCopy: (copy: CopyStart) => Promise<boolean>;
  restartDevServer: () => Promise<string>;
  log: (line: string) => void;
}

export interface Routine {
  places: Places;
  tools: Tools;
  reported: Set<string>;
  hasStartedDevServer: boolean;
}

export interface Copy {
  pid: number;
  worktree: string;
  port: number;
}

export interface Worktree {
  path: string;
  branch: string;
}

export interface Leftover {
  kind: 'branch' | 'worktree';
  name: string;
  reason: string;
}

export function git(routine: Routine, gitArguments: string[]): Promise<string> {
  return routine.tools.run('git', gitArguments, routine.places.mainCheckout);
}

export function firstLine(error: unknown): string {
  return String(error instanceof Error ? error.message : error).split('\n')[0] ?? '';
}

export function reportOnce(routine: Routine, key: string, line: string): void {
  if (routine.reported.has(key)) return;
  routine.reported.add(key);
  routine.tools.log(line);
}

export async function listWorktrees(routine: Routine): Promise<Worktree[]> {
  const output = await git(routine, ['worktree', 'list', '--porcelain']);
  return output.split('\n\n').flatMap(block => {
    const path = block.match(/^worktree (.+)$/m)?.[1];
    const branch = block.match(/^branch refs\/heads\/(.+)$/m)?.[1];
    return path && branch ? [{ path, branch }] : [];
  });
}

export function readCopyFiles(routine: Routine): Copy[] {
  const folder = routine.places.copyFilesFolder;
  if (!existsSync(folder)) return [];
  return readdirSync(folder)
    .filter(name => name.endsWith('.json'))
    .map(name => readJson<Copy>(`${folder}/${name}`, { pid: 0, worktree: '', port: 0 }));
}
