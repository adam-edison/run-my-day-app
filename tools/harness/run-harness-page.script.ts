import { setTimeout as wait } from 'node:timers/promises';

import { forgetOpenApps, listTestedTickets, updateHandTest } from './hand-tests/app-updates';
import { updateMergeReadiness } from './hand-tests/merge-readiness-updates';
import { startPageServer } from './hand-tests/page-server';
import { readHarness } from './harness-settings';
import { describeHarnessError } from './harness.error';

const UPDATE_INTERVAL_MILLISECONDS = 30_000;
const READINESS_INTERVAL_MILLISECONDS = 10_000;
const NO_WAIT_SECONDS = 0;

const harness = readHarness(NO_WAIT_SECONDS);
const runningUpdates = new Set<number>();

forgetOpenApps(harness);
await startPageServer(harness);
void keepMergeReadinessNew();

while (true) {
  const tickets = listTestedTickets(harness).filter(ticket => !runningUpdates.has(ticket));
  tickets.forEach(ticket => void updateAndLog(ticket));
  await wait(UPDATE_INTERVAL_MILLISECONDS);
}

async function keepMergeReadinessNew(): Promise<void> {
  let lastProblem = '';

  while (true) {
    const problem = await findReadinessProblem();

    if (problem !== '' && problem !== lastProblem) {
      process.stdout.write(`${new Date().toISOString()} Pull requests: ${problem}\n`);
    }

    lastProblem = problem;
    await wait(READINESS_INTERVAL_MILLISECONDS);
  }
}

async function findReadinessProblem(): Promise<string> {
  try {
    await updateMergeReadiness(harness);
    return '';
  } catch (error) {
    return describeHarnessError(error);
  }
}

async function updateAndLog(ticketNumber: number): Promise<void> {
  runningUpdates.add(ticketNumber);

  try {
    await updateHandTest(harness, ticketNumber);
  } catch (error) {
    const time = new Date().toISOString();
    process.stdout.write(`${time} #${ticketNumber}: ${describeHarnessError(error)}\n`);
  } finally {
    runningUpdates.delete(ticketNumber);
  }
}
