import { realpathSync } from 'node:fs';

import { listPullRequests } from '../github/pull-requests';
import { chooseGitHubBranchStep, findReasonToKeep } from './clean-up.domain';
import {
  findMainFolder,
  listGitLines,
  listUncommittedFiles,
  listWorktrees,
  runGit,
  type Worktree,
} from './git-folder';
import { freeStreamByNumber } from './harness';
import type { Harness, HeldTicket } from './harness.domain';
import { describeHarnessError, HarnessError, isExpectedError } from './harness.error';
import { runOutsideProgram } from './outside-program';
import { findOwnStream } from './place-store';
import { listHeldTickets, withProgressStore } from './progress-store';
import { readTicketNumber } from './ticket-branch.domain';
import { readBranchTicketState, readTicketStates, type TicketStates } from './ticket-states';

const MAIN = 'main';
const REMOTE_PREFIX = 'origin/';
const LOCAL_BRANCHES = ['for-each-ref', '--format=%(refname:lstrip=2)', 'refs/heads'];
const GITHUB_BRANCHES = ['for-each-ref', '--format=%(refname:lstrip=3)', 'refs/remotes/origin'];
const FREE_COMMAND = 'node_modules/.bin/tsx tools/harness/run-harness-free.script.ts';

interface CleanUp {
  harness: Harness;
  mainFolder: string;
  usedFolder: string;
  pulledBranches: Set<string>;
  ticketStates: TicketStates;
}

export async function cleanUp(harness: Harness, folder: string): Promise<string> {
  const mainFolder = await findMainFolder(harness, folder);
  await updateMain(harness, mainFolder);
  const localBranches = await listOtherBranches(harness, mainFolder, LOCAL_BRANCHES);
  const gitHubBranches = await listOtherBranches(harness, mainFolder, GITHUB_BRANCHES);
  const heldTickets = withProgressStore(harness.databasePath, listHeldTickets);
  const openPulls = await listPullRequests(harness.github, { state: 'open' });
  const branchNumbers = [...localBranches, ...gitHubBranches].map(readTicketNumber);
  const heldNumbers = heldTickets.map(held => held.ticketNumber);
  const run: CleanUp = {
    harness,
    mainFolder,
    usedFolder: realpathSync(folder),
    pulledBranches: new Set(openPulls.map(pull => pull.branch)),
    ticketStates: await readTicketStates(harness.github, [...branchNumbers, ...heldNumbers]),
  };
  const lines = [
    ...(await cleanUpLocalBranches(run, localBranches)),
    ...(await cleanUpGitHubBranches(run, gitHubBranches)),
    ...(await freeFinishedStreams(run, heldTickets)),
  ];
  return lines.length === 0 ? 'There was nothing to clean up.' : lines.join('\n');
}

async function updateMain(harness: Harness, mainFolder: string): Promise<void> {
  const files = await listUncommittedFiles(harness, mainFolder);

  if (files.length > 0) {
    const problem = `${mainFolder} has uncommitted files, so nothing was cleaned up`;
    throw new HarnessError([`${problem}:`, ...files].join('\n'));
  }

  await runGit(harness, mainFolder, ['switch', '--quiet', MAIN]);
  const before = await runGit(harness, mainFolder, ['rev-parse', 'HEAD']);
  await runGit(harness, mainFolder, ['pull', '--quiet', '--ff-only', '--prune']);
  const lockArgs = ['diff', '--name-only', before, 'HEAD', '--', 'package-lock.json'];
  const changedLocks = await listGitLines(harness, mainFolder, lockArgs);

  if (changedLocks.length > 0) {
    await runOutsideProgram(harness.npm, ['install'], mainFolder);
  }
}

async function listOtherBranches(
  harness: Harness,
  folder: string,
  gitArgs: string[]
): Promise<string[]> {
  const branches = await listGitLines(harness, folder, gitArgs);
  return branches.filter(branch => branch !== MAIN && branch !== 'HEAD');
}

async function cleanUpLocalBranches(run: CleanUp, branches: string[]): Promise<string[]> {
  const worktrees = await listWorktrees(run.harness, run.mainFolder);
  const lines: string[] = [];

  for (const branch of branches) {
    const worktree = worktrees.find(listed => listed.branch === branch);

    try {
      lines.push(await cleanUpLocalBranch(run, branch, worktree));
    } catch (error) {
      lines.push(`Kept ${branch}. ${describeHarnessError(error)}`);
    }
  }

  return lines;
}

async function cleanUpLocalBranch(
  { harness, mainFolder, usedFolder, pulledBranches, ticketStates }: CleanUp,
  branch: string,
  worktree: Worktree | undefined
): Promise<string> {
  const containing = ['branch', '--remotes', '--contains', branch];
  const files = worktree === undefined ? [] : await listUncommittedFiles(harness, worktree.folder);
  const gitHubCopies = await listGitLines(harness, mainFolder, containing);
  const reason = findReasonToKeep({
    hasOpenPullRequest: pulledBranches.has(branch),
    isTicketOpen: readBranchTicketState(ticketStates, branch) === 'open',
    isUsedHere: worktree !== undefined && `${usedFolder}/`.startsWith(`${worktree.folder}/`),
    hasUncommittedFiles: files.length > 0,
    isOnGitHub: gitHubCopies.length > 0,
  });

  if (reason !== undefined) {
    return `Kept ${branch}, because ${reason}.`;
  }

  if (worktree !== undefined) {
    await removeWorktree(harness, mainFolder, worktree);
  }

  return deleteLocalBranch(harness, mainFolder, branch);
}

async function removeWorktree(
  harness: Harness,
  mainFolder: string,
  { folder, isLocked }: Worktree
): Promise<void> {
  if (isLocked) {
    await runGit(harness, mainFolder, ['worktree', 'unlock', folder]);
  }

  await runGit(harness, mainFolder, ['worktree', 'remove', folder]);
}

async function deleteLocalBranch(
  harness: Harness,
  mainFolder: string,
  branch: string
): Promise<string> {
  try {
    await runGit(harness, mainFolder, ['branch', '--delete', branch]);
    return `Removed ${branch}.`;
  } catch (error) {
    if (!isExpectedError(error)) {
      throw error;
    }

    const command = `git -C ${mainFolder} branch -D ${branch}`;
    return `Kept ${branch}, because git says that it is not merged. To delete it, run: ${command}`;
  }
}

async function cleanUpGitHubBranches(
  { harness, mainFolder, pulledBranches, ticketStates }: CleanUp,
  branches: string[]
): Promise<string[]> {
  const mergedArgs = [...GITHUB_BRANCHES, '--merged', `${REMOTE_PREFIX}${MAIN}`];
  const merged = new Set(await listOtherBranches(harness, mainFolder, mergedArgs));
  const steps = branches.map(branch => ({
    branch,
    step: chooseGitHubBranchStep({
      hasOpenPullRequest: pulledBranches.has(branch),
      isTicketClosed: readBranchTicketState(ticketStates, branch) === 'closed',
      isInMain: merged.has(branch),
    }),
  }));
  const reported = steps.filter(({ step }) => step === 'report');
  const deleted = steps.filter(({ step }) => step === 'delete').map(({ branch }) => branch);

  if (deleted.length > 0) {
    await runGit(harness, mainFolder, ['push', '--quiet', 'origin', '--delete', ...deleted]);
  }

  return [
    ...deleted.map(branch => `Deleted ${branch} on GitHub.`),
    ...reported.map(
      ({ branch }) => `Kept ${branch} on GitHub, because main does not have all its commits.`
    ),
  ];
}

async function freeFinishedStreams(
  { harness, ticketStates }: CleanUp,
  heldTickets: HeldTicket[]
): Promise<string[]> {
  const ownStream = findOwnStream(harness);
  const finished = heldTickets.filter(held => ticketStates.get(held.ticketNumber) === 'closed');
  const lines: string[] = [];

  for (const { stream, ticketNumber } of finished) {
    if (stream === ownStream) {
      lines.push(
        `Stream ${stream} still holds #${ticketNumber}, which is closed. ` +
          `Freeing it ends this session. To free it, run: ${FREE_COMMAND} ${stream}`
      );
    } else {
      lines.push(await freeStreamByNumber(harness, String(stream)));
    }
  }

  return lines;
}
