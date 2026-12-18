import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { readCopies, ticketOf, toCopyAddress, writeJson } from './hand-tests.mts';
import {
  firstLine,
  listWorktrees,
  readCopyFiles,
  reportOnce,
  type Routine,
  type RoutinePullRequest,
} from './routine.mts';

const FIRST_COPY_PORT = 3200;
const PORT_STEP = 100;

export async function startReadyCopies(
  routine: Routine,
  open: RoutinePullRequest[]
): Promise<void> {
  const worktrees = await listWorktrees(routine);
  for (const pullRequest of open.filter(found => isReady(routine, found))) {
    const ticket = ticketOf(pullRequest.headRefName) ?? '';
    const worktree = worktrees.find(found => found.branch === pullRequest.headRefName)?.path;
    const hasCopy = readCopyFiles(routine).some(copy => copy.worktree === worktree);
    if (readCopies(routine.places)[ticket] || hasCopy) continue;
    if (worktree) {
      await startCopy(routine, pullRequest, worktree);
    } else {
      const line = `AUTO COPY FAILED ${ticket}: no worktree has the branch ${pullRequest.headRefName}`;
      reportOnce(routine, line, line);
    }
  }
}

function handTestSteps(routine: Routine, ticket: string): string {
  return `${routine.places.handTestsFolder}/test-steps-${ticket}.md`;
}

function isReady(routine: Routine, pullRequest: RoutinePullRequest): boolean {
  const ticket = ticketOf(pullRequest.headRefName) ?? '';
  return Boolean(ticket) && !pullRequest.isDraft && existsSync(handTestSteps(routine, ticket));
}

async function startCopy(routine: Routine, pullRequest: RoutinePullRequest, worktree: string) {
  const { places, tools } = routine;
  const ticket = ticketOf(pullRequest.headRefName) ?? '';
  const failedKey = `copy-${pullRequest.number}-${pullRequest.headRefOid}`;
  if (routine.reported.has(failedKey)) return;
  const port = nextFreePort(routine);
  const logFile = `${places.copyLogsFolder}/copy-${ticket}.log`;
  try {
    await tools.run('npm', ['install'], worktree);
    await tools.run('npm', ['run', 'build:web'], worktree);
    if (!(await tools.startCopy({ worktree, port, logFile }))) throw new Error(`see ${logFile}`);
  } catch (error) {
    reportOnce(routine, failedKey, `AUTO COPY FAILED ${ticket}: ${firstLine(error)}`);
    return;
  }
  const address = `http://localhost:${port}`;
  const steps = handTestSteps(routine, ticket);
  if (existsSync(steps)) writeFileSync(steps, toCopyAddress(readFileSync(steps, 'utf8'), address));
  writeJson(places.copiesFile, { ...readCopies(places), [ticket]: address });
  tools.log(`AUTO COPY ${ticket} ${address}`);
}

function nextFreePort(routine: Routine): number {
  const addresses = Object.values(readCopies(routine.places));
  const used = new Set([
    ...addresses.map(address => Number(address.split(':').at(-1))),
    ...readCopyFiles(routine).map(copy => copy.port),
  ]);
  let port = FIRST_COPY_PORT;
  while (used.has(port)) port += PORT_STEP;
  return port;
}
