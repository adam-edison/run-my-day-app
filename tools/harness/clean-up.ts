import { existsSync, realpathSync } from 'node:fs';

import { listPullRequests } from '../github/pull-requests';
import { readTicketNumber } from '../github/ticket-branch.domain';
import { chooseGitHubBranchStep, findReasonToKeep } from './clean-up.domain';
import {
  findMainFolder,
  LOCAL_BRANCHES,
  listGitLines,
  listUncommittedFiles,
  listUnsavedFiles,
  listWorktrees,
  runGit,
  type Worktree,
} from './git-folder';
import type { Harness } from './harness.domain';
import { describeHarnessError, HarnessError } from './harness.error';
import { runOutsideProgram } from './outside-program';
import { readBranchTicketState, readTicketStates, type TicketStates } from './ticket-states';

const MAIN = 'main';
const REMOTE_PREFIX = 'origin/';
const GITHUB_BRANCHES = ['for-each-ref', '--format=%(refname:lstrip=3)', 'refs/remotes/origin'];
const WITHOUT_HINTS = ['-c', 'advice.forceDeleteBranch=false'];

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
  const openPulls = await listPullRequests(harness.github, { state: 'open' });
  const branchNumbers = [...localBranches, ...gitHubBranches].map(readTicketNumber);
  const run: CleanUp = {
    harness,
    mainFolder,
    usedFolder: realpathSync(folder),
    pulledBranches: new Set(openPulls.map(pull => pull.branch)),
    ticketStates: await readTicketStates(harness.github, branchNumbers),
  };
  const lines = [
    ...(await cleanUpLocalBranches(run, localBranches)),
    ...(await cleanUpGitHubBranches(run, gitHubBranches)),
  ];
  return lines.length === 0 ? 'There was nothing to clean up.' : lines.join('\n');
}

async function updateMain(harness: Harness, mainFolder: string): Promise<void> {
  const files = await listUnsavedFiles(harness, mainFolder);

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
  const files = worktree === undefined ? [] : await listUnsavedFiles(harness, worktree.folder);
  const gitHubCopies = await listGitLines(harness, mainFolder, containing);
  const ticketState = readBranchTicketState(ticketStates, branch);
  const reason = findReasonToKeep({
    hasOpenPullRequest: pulledBranches.has(branch),
    isTicketOpen: ticketState === 'open',
    isTicketClosed: ticketState === 'closed',
    isUsedHere: worktree !== undefined && `${usedFolder}/`.startsWith(`${worktree.folder}/`),
    hasUncommittedFiles: files.length > 0,
    isOnGitHub: gitHubCopies.length > 0,
  });

  if (reason !== undefined) {
    return `Kept ${branch}, because ${reason}.`;
  }

  if (worktree === undefined) {
    return deleteLocalBranch(harness, mainFolder, branch);
  }

  await removeWorktree(harness, mainFolder, worktree);
  const branchLine = await deleteLocalBranch(harness, mainFolder, branch);
  return `Removed the folder of ${branch}. ${branchLine}`;
}

async function removeWorktree(
  harness: Harness,
  mainFolder: string,
  { folder, isLocked }: Worktree
): Promise<void> {
  if (isLocked) {
    await runGit(harness, mainFolder, ['worktree', 'unlock', folder]);
  }

  const forceArgs = (await hasOnlyMissingFiles(harness, folder)) ? ['--force'] : [];
  await runGit(harness, mainFolder, ['worktree', 'remove', ...forceArgs, folder]);
}

async function hasOnlyMissingFiles(harness: Harness, folder: string): Promise<boolean> {
  if (!existsSync(folder)) {
    return false;
  }

  const changedFiles = await listUncommittedFiles(harness, folder);
  const unsavedFiles = await listUnsavedFiles(harness, folder);
  return changedFiles.length > 0 && unsavedFiles.length === 0;
}

async function deleteLocalBranch(
  harness: Harness,
  mainFolder: string,
  branch: string
): Promise<string> {
  try {
    await runGit(harness, mainFolder, [...WITHOUT_HINTS, 'branch', '--delete', branch]);
    return `Removed ${branch}.`;
  } catch (error) {
    const reason = describeHarnessError(error);
    const command = `git -C ${mainFolder} branch -D ${branch}`;
    return `Kept the branch ${branch}. ${reason}. To delete it, run: ${command}`;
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
  const lines = reported.map(
    ({ branch }) => `Kept ${branch} on GitHub, because main does not have all its commits.`
  );

  for (const { branch } of steps.filter(({ step }) => step === 'delete')) {
    lines.push(await deleteGitHubBranch(harness, mainFolder, branch));
  }

  return lines;
}

async function deleteGitHubBranch(
  harness: Harness,
  mainFolder: string,
  branch: string
): Promise<string> {
  try {
    await runGit(harness, mainFolder, ['push', '--quiet', 'origin', '--delete', branch]);
    return `Deleted ${branch} on GitHub.`;
  } catch (error) {
    return `${branch} was not deleted on GitHub. ${describeHarnessError(error)}`;
  }
}
