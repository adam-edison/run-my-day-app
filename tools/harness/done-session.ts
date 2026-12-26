import { join } from 'node:path';

import { readTicket } from '../github/tickets';
import { cleanUp } from './clean-up';
import { saveFinishedTicket, saveSessionDone, type FinishedTicket } from './finished-tickets';
import { TICKET_CLOSED_REASON } from './github-posts.domain';
import { freeHeldStream } from './harness';
import { listStreamChoices, type Harness, type HeldTicket } from './harness.domain';
import { describeHarnessError, HarnessError } from './harness.error';
import { findOwnStream } from './place-store';
import { inTransaction, listHeldTickets, withProgressStore } from './progress-store';
import { toCloneFolder } from './stream-clones';
import type { StreamWithSession } from './stream-session.domain';
import { listUnsavedWork } from './unsaved-work';

const DONE_SCRIPT = 'tools/harness/run-harness-done.script.ts';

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

  withProgressStore(harness.databasePath, database =>
    inTransaction(database, () => {
      saveFinishedTicket(database, ticketNumber, TICKET_CLOSED_REASON);
      saveSessionDone(database, ticketNumber);
    })
  );
  return (
    `Stream ${stream} is marked done with #${ticketNumber}. ` +
    'The next check of the harness ends its session and cleans up.'
  );
}

export async function endDoneSession(harness: Harness, own: StreamWithSession): Promise<string[]> {
  const { session, saved } = own;

  if (session?.pid !== undefined && session.isWorking) {
    return [];
  }

  await freeHeldStream(harness, saved.stream, [own]);
  const cleanUpLines = await cleanUpClone(harness, saved.stream);
  return ['freed, because its session is done', ...cleanUpLines];
}

export function writeFinishMessage(
  harness: Harness,
  { ticketNumber, reason }: FinishedTicket
): string {
  const command = `${harness.check.path} ${join(harness.repositoryFolder, DONE_SCRIPT)}`;
  return [
    `#${ticketNumber} is finished, because ${reason}.`,
    'The harness cleans up its folder and branches automatically, so clean up nothing yourself.',
    'When a task other than cleanup remains after the merge, do it now.',
    `Then mark this session done with this command:\n${command}`,
    'When the command refuses, follow the harness-done skill.',
  ].join('\n');
}

function findHeldTicket(harness: Harness, streamText: string | undefined): HeldTicket {
  const heldTickets = withProgressStore(harness.databasePath, listHeldTickets);

  if (heldTickets.length === 0) {
    throw new HarnessError('No stream holds a ticket, so there is nothing to mark done.');
  }

  const stream = streamText === undefined ? findOwnStream(harness) : Number(streamText);
  const held = heldTickets.find(ticket => ticket.stream === stream);

  if (held === undefined) {
    const streams = heldTickets.map(ticket => ticket.stream);
    const choices = listStreamChoices(streams.sort((first, second) => first - second));
    throw new HarnessError(`Name a stream that holds a ticket: ${choices}.`);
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
