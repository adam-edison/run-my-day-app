import { join } from 'node:path';

import { requireProjectTicket, setTicketStatus } from '../github/build-order';
import { IN_PROGRESS } from '../github/github.domain';
import { nameTicketBranch } from '../github/ticket-branch.domain';
import { readTicket } from '../github/tickets';
import { findMainFolder, listGitLines, listWorktrees, runGit } from './git-folder';
import { describeTicket, type Harness } from './harness.domain';
import { describeHarnessError, HarnessError } from './harness.error';
import { runOutsideProgram } from './outside-program';

const WORKTREES_FOLDER = '.claude/worktrees';
const LOCAL_PREFIX = 'refs/heads/';
const REMOTE_PREFIX = 'refs/remotes/origin/';

interface TicketBranch {
  name: string;
  isLocal: boolean;
  isOnGitHub: boolean;
}

export async function beginTicket(
  harness: Harness,
  folder: string,
  numberText: string | undefined
): Promise<string> {
  const number = readNumber(numberText);
  const { title, isOpen } = await readTicket(harness.github, number);

  if (!isOpen) {
    throw new HarnessError(`#${number} is closed, so nothing was started`);
  }

  await setInProgress(harness, number);
  await runGit(harness, folder, ['fetch', '--quiet', '--prune', 'origin']);
  const branch = await chooseBranch(harness, folder, { number, title });
  const workFolder = await openWorktree(harness, folder, branch);

  const updateLines = await matchGitHub(harness, workFolder, branch);
  await runOutsideProgram(harness.npm, ['install'], workFolder);
  return [
    `${describeTicket(number, title)} is In Progress.`,
    `Branch: ${branch.name}`,
    `Folder: ${workFolder}`,
    ...updateLines,
  ].join('\n');
}

function readNumber(text: string | undefined): number {
  const number = Number(text?.replace(/^#/, ''));

  if (!Number.isInteger(number) || number < 1) {
    throw new HarnessError('Give the number of the ticket, such as 38');
  }

  return number;
}

async function setInProgress({ github }: Harness, number: number): Promise<void> {
  const { itemId, status } = await requireProjectTicket(github, number);

  if (status !== IN_PROGRESS) {
    await setTicketStatus(github, itemId, IN_PROGRESS);
  }
}

async function chooseBranch(
  harness: Harness,
  folder: string,
  { number, title }: { number: number; title: string }
): Promise<TicketBranch> {
  const patterns = [`${LOCAL_PREFIX}${number}-*`, `${REMOTE_PREFIX}${number}-*`];
  const listArgs = ['for-each-ref', '--format=%(refname)', ...patterns];
  const references = await listGitLines(harness, folder, listArgs);
  const names = new Set(
    references.map(reference => reference.replace(LOCAL_PREFIX, '').replace(REMOTE_PREFIX, ''))
  );

  if (names.size > 1) {
    const list = [...names].join(', ');
    throw new HarnessError(`#${number} has more than one branch, so none was opened: ${list}`);
  }

  const [name = nameTicketBranch(number, title)] = names;
  return {
    name,
    isLocal: references.includes(`${LOCAL_PREFIX}${name}`),
    isOnGitHub: references.includes(`${REMOTE_PREFIX}${name}`),
  };
}

async function openWorktree(
  harness: Harness,
  folder: string,
  { name, isLocal, isOnGitHub }: TicketBranch
): Promise<string> {
  const worktrees = await listWorktrees(harness, folder);
  const existing = worktrees.find(worktree => worktree.branch === name);

  if (existing !== undefined) {
    return existing.folder;
  }

  const mainFolder = await findMainFolder(harness, folder);
  const workFolder = join(mainFolder, WORKTREES_FOLDER, name);
  const newBranch = isOnGitHub
    ? ['--track', '-b', name, workFolder, `origin/${name}`]
    : ['--no-track', '-b', name, workFolder, 'origin/main'];
  const branchArgs = isLocal ? [workFolder, name] : newBranch;
  await runGit(harness, folder, ['worktree', 'add', '--quiet', ...branchArgs]);
  return workFolder;
}

async function matchGitHub(
  harness: Harness,
  workFolder: string,
  { name, isOnGitHub }: TicketBranch
): Promise<string[]> {
  if (!isOnGitHub) {
    await runGit(harness, workFolder, ['push', '--quiet', '--set-upstream', 'origin', name]);
    return [];
  }

  try {
    await runGit(harness, workFolder, ['merge', '--quiet', '--ff-only', `origin/${name}`]);
    return [];
  } catch (error) {
    const reason = describeHarnessError(error);
    const problem = 'This folder does not have the newest commits of the branch on GitHub';
    return [`${problem}. Merge origin/${name} before you build. ${reason}`];
  }
}
