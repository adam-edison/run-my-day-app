import { existsSync } from 'node:fs';
import { readCopies, readJson, readMergeQueue, ticketOf, writeJson } from './hand-tests.mts';
import {
  firstLine,
  git,
  listWorktrees,
  readCopyFiles,
  reportOnce,
  type Copy,
  type Leftover,
  type Routine,
  type RoutinePullRequest,
  type Worktree,
} from './routine.mts';

interface Merge {
  pullRequest: RoutinePullRequest;
  worktree?: Worktree;
  copy?: Copy;
}

export async function cleanUpMerges(
  routine: Routine,
  open: RoutinePullRequest[],
  merged: RoutinePullRequest[]
): Promise<void> {
  await pruneLeftovers(routine);
  const queued = new Set(readMergeQueue(routine.places).map(entry => entry.number));
  const openBranches = new Set(open.map(pullRequest => pullRequest.headRefName));
  const worktrees = await listWorktrees(routine);
  const copies = readCopyFiles(routine);
  for (const pullRequest of merged) {
    if (openBranches.has(pullRequest.headRefName)) continue;
    const worktree = worktrees.find(found => found.branch === pullRequest.headRefName);
    const copy = worktree && copies.find(found => found.worktree === worktree.path);
    if (queued.has(pullRequest.number) || copy) {
      await cleanUp(routine, open, { pullRequest, worktree, copy });
    }
  }
}

async function cleanUp(routine: Routine, open: RoutinePullRequest[], merge: Merge): Promise<void> {
  const { pullRequest, worktree, copy } = merge;
  if (copy && !(await stopCopy(routine, copy))) return;
  dropCopyEntries(routine, open, merge);
  if (worktree && worktree.path !== routine.places.mainCheckout) {
    await removeWorktree(routine, worktree.path);
  }
  await deleteBranch(routine, pullRequest.headRefName);
  const queue = readMergeQueue(routine.places);
  const kept = queue.filter(entry => entry.number !== pullRequest.number);
  writeJson(routine.places.mergeQueueFile, kept);
  routine.tools.log(`AUTO CLEANUP ${pullRequest.number}`);
}

async function stopCopy(routine: Routine, copy: Copy): Promise<boolean> {
  const command = await routine.tools
    .run('ps', ['-p', String(copy.pid), '-o', 'command='], routine.places.mainCheckout)
    .catch(() => '');
  if (!command.includes('start-copy.mts')) return true;
  try {
    await routine.tools.stopCopy(copy.pid);
    return true;
  } catch (error) {
    addLeftover(routine, { kind: 'worktree', name: copy.worktree, reason: firstLine(error) });
    return false;
  }
}

function dropCopyEntries(routine: Routine, open: RoutinePullRequest[], merge: Merge): void {
  const ticket = ticketOf(merge.pullRequest.headRefName);
  const isTicketOpen = open.some(pullRequest => ticketOf(pullRequest.headRefName) === ticket);
  const copies = readCopies(routine.places);
  const kept = Object.entries(copies).filter(([key, address]) => {
    const isStoppedCopy = merge.copy && address.endsWith(`:${merge.copy.port}`);
    return !isStoppedCopy && (isTicketOpen || key !== ticket);
  });
  if (kept.length === Object.keys(copies).length) return;
  writeJson(routine.places.copiesFile, Object.fromEntries(kept));
}

async function removeWorktree(routine: Routine, path: string): Promise<void> {
  try {
    await git(routine, ['worktree', 'remove', path]);
  } catch (error) {
    addLeftover(routine, { kind: 'worktree', name: path, reason: firstLine(error) });
  }
}

async function deleteBranch(routine: Routine, branch: string): Promise<void> {
  if (!(await hasBranch(routine, branch))) return;
  try {
    await git(routine, ['branch', '-d', branch]);
  } catch (error) {
    if (await mergesNothing(routine, branch)) {
      await git(routine, ['branch', '-D', branch]);
      return;
    }
    addLeftover(routine, { kind: 'branch', name: branch, reason: firstLine(error) });
  }
}

async function mergesNothing(routine: Routine, branch: string): Promise<boolean> {
  try {
    const tree = (await git(routine, ['merge-tree', '--write-tree', 'origin/main', branch])).trim();
    const mainTree = (await git(routine, ['rev-parse', 'origin/main^{tree}'])).trim();
    return tree === mainTree;
  } catch {
    return false;
  }
}

async function hasBranch(routine: Routine, branch: string): Promise<boolean> {
  const reference = `refs/heads/${branch}`;
  return git(routine, ['show-ref', '--verify', '--quiet', reference]).then(
    () => true,
    () => false
  );
}

function addLeftover(routine: Routine, leftover: Leftover): void {
  const file = routine.places.leftoversFile;
  const leftovers = readJson<Leftover[]>(file, []).filter(found => found.name !== leftover.name);
  writeJson(file, [...leftovers, leftover]);
  const line = `AUTO CLEANUP LEFT ${leftover.kind} ${leftover.name}: ${leftover.reason}`;
  reportOnce(routine, line, line);
}

export async function pruneLeftovers(routine: Routine): Promise<void> {
  const file = routine.places.leftoversFile;
  const leftovers = readJson<Leftover[]>(file, []);
  if (leftovers.length === 0) return;
  const kept: Leftover[] = [];
  for (const leftover of leftovers) {
    const isLeft =
      leftover.kind === 'worktree'
        ? existsSync(leftover.name)
        : await hasBranch(routine, leftover.name);
    if (isLeft) kept.push(leftover);
  }
  if (kept.length !== leftovers.length) writeJson(file, kept);
}
