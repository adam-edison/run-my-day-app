import { existsSync } from 'node:fs';
import { rename, rm } from 'node:fs/promises';
import { join } from 'node:path';

import type { Harness, HeldTicket } from './harness.domain';
import { HarnessError } from './harness.error';
import { runOutsideProgram } from './outside-program';

export function toCloneFolder(harness: Harness, stream: number): string {
  return `${harness.cloneFolderPrefix}${stream}`;
}

export async function prepareClone(harness: Harness, stream: number): Promise<void> {
  const folder = toCloneFolder(harness, stream);

  if (!existsSync(folder)) {
    await createClone(harness, folder);
  }

  const finishedInstallPath = join(folder, 'node_modules/.package-lock.json');

  if (!existsSync(finishedInstallPath)) {
    await runOutsideProgram(harness.npm, ['ci'], folder);
  }
}

export async function findWorkFolder(
  harness: Harness,
  { stream, ticketNumber }: HeldTicket
): Promise<string> {
  const cloneFolder = toCloneFolder(harness, stream);

  if (!existsSync(cloneFolder)) {
    throw new HarnessError(`${cloneFolder} does not exist. Starting the harness creates it.`);
  }

  const listArgs = ['worktree', 'list', '--porcelain'];
  const output = await runOutsideProgram(harness.git, listArgs, cloneFolder);
  const worktrees = output.split('\n\n');
  const isTicketBranch = new RegExp(`^branch refs/heads/${ticketNumber}-`, 'm');
  const ticketWorktree = worktrees.find(worktree => isTicketBranch.test(worktree));
  return /^worktree (.+)$/m.exec(ticketWorktree ?? '')?.[1] ?? cloneFolder;
}

async function createClone(harness: Harness, folder: string): Promise<void> {
  const unfinishedFolder = `${folder}-unfinished`;
  await rm(unfinishedFolder, { recursive: true, force: true });
  const remoteArgs = ['remote', 'get-url', 'origin'];
  const remoteOutput = await runOutsideProgram(harness.git, remoteArgs, harness.repositoryFolder);
  const remoteAddress = remoteOutput.trim();
  await runOutsideProgram(harness.git, ['clone', '--quiet', remoteAddress, unfinishedFolder]);
  await rename(unfinishedFolder, folder);
}
