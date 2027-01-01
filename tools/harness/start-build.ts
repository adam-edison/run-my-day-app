import type { DatabaseSync } from 'node:sqlite';

import type { ProjectTicket } from '../github/github.domain';
import { readBuildOrder } from './build-order';
import { listOpenBuilds, saveBuildStarted, saveBuildWaiting, saveNewBuild } from './build-store';
import { HARNESS_LINE } from './hand-tests/hand-test-message.domain';
import { addStreamMessage } from './hand-tests/stream-messages';
import { listAreaLabels, type Harness } from './harness.domain';
import { inTransaction, listHeldTickets, withProgressStore } from './progress-store';
import { listTicketsAhead, writeStartText, writeWaitText } from './ticket-builds.domain';
import { requireTicketNumber } from './ticket-number';

export async function startBuild(
  harness: Harness,
  numberText: string | undefined
): Promise<string> {
  const ticketNumber = requireTicketNumber(numberText);
  const buildOrder = await readBuildOrder(harness);
  const ahead = withProgressStore(harness.databasePath, database =>
    inTransaction(database, () => {
      saveOlderBuilds(database, buildOrder, ticketNumber);
      return startOrWait(database, ticketNumber);
    })
  );
  return ahead.length === 0 ? writeStartText(ticketNumber) : writeWaitText(ticketNumber, ahead);
}

export function startWaitingBuilds({ databasePath }: Harness): void {
  withProgressStore(databasePath, database =>
    inTransaction(database, () => {
      const waiting = listOpenBuilds(database).filter(({ state }) => state === 'waiting');

      waiting.forEach(({ ticketNumber }) => {
        if (startOrWait(database, ticketNumber).length === 0) {
          addStreamMessage(database, ticketNumber, writeTurnMessage(ticketNumber));
        }
      });
    })
  );
}

function saveOlderBuilds(
  database: DatabaseSync,
  buildOrder: ProjectTicket[],
  ownNumber: number
): void {
  const heldNumbers = listHeldTickets(database).map(held => held.ticketNumber);
  const savedNumbers = listOpenBuilds(database).map(build => build.ticketNumber);
  const older = buildOrder.filter(
    ({ number }) => heldNumbers.includes(number) && !savedNumbers.includes(number)
  );
  older.forEach(ticket =>
    saveNewBuild(database, {
      ticketNumber: ticket.number,
      areas: listAreaLabels(ticket),
      state: ticket.number === ownNumber ? 'planning' : 'building',
    })
  );
}

function startOrWait(database: DatabaseSync, ticketNumber: number): number[] {
  const ahead = listTicketsAhead(ticketNumber, listOpenBuilds(database));

  if (ahead.length === 0) {
    saveBuildStarted(database, ticketNumber);
  } else {
    saveBuildWaiting(database, ticketNumber);
  }

  return ahead;
}

function writeTurnMessage(ticketNumber: number): string {
  return [
    `${writeStartText(ticketNumber)} The tickets before it in the same area are finished.`,
    'Follow the build-ticket skill now, from its first step. When the newest main changes ' +
      'something that the confirmed plan depends on, correct the plan first.',
    HARNESS_LINE,
  ].join('\n\n');
}
