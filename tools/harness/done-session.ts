import { readTicket } from '../github/tickets';
import { cleanUp } from './clean-up';
import {
  findFinishedTicket,
  saveFinishedTicket,
  saveSessionDone,
  takeBackSessionDone,
} from './finished-tickets';
import { TICKET_CLOSED_REASON } from './github-posts.domain';
import { freeHeldStream } from './harness';
import {
  listStreamChoices,
  parseStreamNumber,
  type Harness,
  type HeldTicket,
} from './harness.domain';
import { describeHarnessError, HarnessError } from './harness.error';
import { findOwnStream } from './place-store';
import { inTransaction, listHeldTickets, withProgressStore } from './progress-store';
import { toCloneFolder } from './stream-clones';
import type { StreamWithSession } from './stream-session.domain';
import { readStreams } from './stream-sessions';
import { listUnsavedWork } from './unsaved-work';

export async function markSessionDone(harness: Harness, streamText?: string): Promise<string> {
  const held = findHeldTicket(harness, streamText);
  const { stream, ticketNumber } = held;
  const refusal = `Stream ${stream} was not marked done`;
  const { isOpen } = await readTicket(harness.github, ticketNumber);

  if (isOpen) {
    throw new HarnessError(`${refusal}, because #${ticketNumber} is still open.`);
  }

  const unsavedWork = await listUnsavedWork(harness, held);

  if (unsavedWork.length > 0) {
    const problem = `${refusal}, because this work is not on GitHub:`;
    throw new HarnessError([problem, ...unsavedWork].join('\n'));
  }

  const end = { ticketNumber, reason: TICKET_CLOSED_REASON, isTicketClosed: true };
  withProgressStore(harness.databasePath, database =>
    inTransaction(database, () => {
      saveFinishedTicket(database, end);
      saveSessionDone(database, ticketNumber);
    })
  );
  return (
    `Stream ${stream} is marked done with #${ticketNumber}. ` +
    'The next check of the harness ends its session and cleans up.'
  );
}

export async function endDoneSessions(harness: Harness): Promise<string[]> {
  const heldTickets = withProgressStore(harness.databasePath, listHeldTickets);
  const done = heldTickets.filter(
    ({ ticketNumber }) => findFinishedTicket(harness, ticketNumber)?.isSessionDone === true
  );

  if (done.length === 0) {
    return [];
  }

  const streams = await readStreams(harness);
  const lines: string[] = [];

  for (const held of done) {
    const own = streams.find(({ saved }) => saved.stream === held.stream);
    const streamLines = await endDoneSession(harness, held, own);
    lines.push(...streamLines.map(line => `Stream ${held.stream}: ${line}`));
  }

  return lines;
}

async function endDoneSession(
  harness: Harness,
  held: HeldTicket,
  own: StreamWithSession | undefined
): Promise<string[]> {
  if (own?.session?.pid !== undefined && own.session.isWorking) {
    return [];
  }

  try {
    const unsavedWork = await listUnsavedWork(harness, held);

    if (unsavedWork.length > 0) {
      withProgressStore(harness.databasePath, database =>
        takeBackSessionDone(database, held.ticketNumber)
      );
      return ['not ended, because it has new work that is not on GitHub', ...unsavedWork];
    }

    await freeHeldStream(harness, held.stream, own === undefined ? [] : [own]);
    const cleanUpLines = await cleanUpClone(harness, held.stream);
    return ['freed, because its session is done', ...cleanUpLines];
  } catch (error) {
    return [describeHarnessError(error)];
  }
}

function findHeldTicket(harness: Harness, streamText: string | undefined): HeldTicket {
  const heldTickets = withProgressStore(harness.databasePath, listHeldTickets);

  if (heldTickets.length === 0) {
    throw new HarnessError('No stream holds a ticket, so there is nothing to mark done.');
  }

  const listed = heldTickets.map(ticket => ticket.stream);
  const choices = listed.sort((first, second) => first - second);
  const stream =
    streamText === undefined ? findOwnStream(harness) : parseStreamNumber(streamText, choices);
  const held = heldTickets.find(ticket => ticket.stream === stream);

  if (held === undefined) {
    throw new HarnessError(`Name a stream that holds a ticket: ${listStreamChoices(choices)}.`);
  }

  return held;
}

async function cleanUpClone(harness: Harness, stream: number): Promise<string[]> {
  try {
    const result = await cleanUp(harness, toCloneFolder(harness, stream));
    return result.split('\n');
  } catch (error) {
    return [`The clean-up did not finish. ${describeHarnessError(error)}`];
  }
}
