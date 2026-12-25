import { setTimeout as wait } from 'node:timers/promises';

import { forgetOpenApps, listWaitingTickets, updateHandTest } from './hand-tests/app-updates';
import { startPageServer } from './hand-tests/page-server';
import { readHarness } from './harness-settings';
import { describeHarnessError } from './harness.error';

const UPDATE_INTERVAL_MILLISECONDS = 30_000;
const NO_WAIT_SECONDS = 0;

const harness = readHarness(NO_WAIT_SECONDS);
const runningUpdates = new Set<number>();

forgetOpenApps(harness);
await startPageServer(harness);

while (true) {
  const tickets = listWaitingTickets(harness).filter(ticket => !runningUpdates.has(ticket));
  tickets.forEach(ticket => void updateAndLog(ticket));
  await wait(UPDATE_INTERVAL_MILLISECONDS);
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
