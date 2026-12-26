import { readTicketNumber } from '../../github/ticket-branch.domain';
import { readWorkingComment } from '../../github/working-comment';
import { runGit } from '../git-folder';
import type { Harness } from '../harness.domain';
import { HarnessError } from '../harness.error';
import { inTransaction, listHeldTickets, withProgressStore } from '../progress-store';
import { readHandTestText } from './hand-test-format.domain';
import { readHandTest } from './hand-test-store';
import { readPageAddress } from './page-program';
import { saveHandTest } from './save-hand-test';

const SECTION = 'Hand test';

export interface PublishOptions {
  needsApp: boolean;
  casesToRepeat: number[];
}

export async function publishHandTest(
  harness: Harness,
  folder: string,
  { needsApp, casesToRepeat }: PublishOptions
): Promise<string> {
  const ticketNumber = await readHeldTicket(harness, folder);
  const text = await readWorkingComment(harness.github, ticketNumber, SECTION);
  const { handTest, problems } = readHandTestText(text);

  if (problems.length > 0) {
    const start = `The hand test of #${ticketNumber} is not on the page yet. Correct it first`;
    throw new HarnessError([`${start}:`, ...problems].join('\n'));
  }

  const missingCase = casesToRepeat.find(number => handTest.cases[number - 1] === undefined);

  if (missingCase !== undefined) {
    throw new HarnessError(`The hand test of #${ticketNumber} has no test case ${missingCase}.`);
  }

  const isWaiting = withProgressStore(harness.databasePath, database =>
    inTransaction(database, () => {
      saveHandTest(database, { ticketNumber, handTest, needsApp, casesToRepeat });
      return readHandTest(database, ticketNumber)?.isWaiting === true;
    })
  );
  const address = `${await readPageAddress(harness)}/#${ticketNumber}`;

  if (isWaiting) {
    return `The hand test of #${ticketNumber} waits for the developer at ${address}`;
  }

  return [
    `The hand test of #${ticketNumber} does not wait for the developer, because its steps did not change.`,
    'To ask for a test case again, run this script with --again and the number of the test case.',
  ].join('\n');
}

async function readHeldTicket(harness: Harness, folder: string): Promise<number> {
  const branch = await runGit(harness, folder, ['branch', '--show-current']);
  const ticketNumber = readTicketNumber(branch);

  if (ticketNumber === undefined) {
    throw new HarnessError(`${folder} is not on the branch of a ticket`);
  }

  const heldTickets = withProgressStore(harness.databasePath, listHeldTickets);
  const isHeld = heldTickets.some(held => held.ticketNumber === ticketNumber);

  if (!isHeld) {
    throw new HarnessError(
      `No stream holds #${ticketNumber}, so nothing would receive the results of its hand test.`
    );
  }

  return ticketNumber;
}
