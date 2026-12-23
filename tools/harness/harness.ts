import type { DatabaseSync } from 'node:sqlite';

import { readBuildOrder } from './build-order';
import {
  describeStreams,
  describeTicket,
  listStreamChoices,
  parseStreamNumber,
  pickNextTicket,
  type BuildOrderTicket,
  type Harness,
  type TicketPick,
} from './harness.domain';
import { HarnessError } from './harness.error';
import {
  freeStream,
  holdTicket,
  inTransaction,
  listHeldTickets,
  withProgressStore,
} from './progress-store';
import { endStreamSession } from './stream-sessions';

const FAILED_EXIT_CODE = 1;

export async function pickTicketForFreeStream(harness: Harness): Promise<string> {
  const buildOrder = await readBuildOrder(harness.gh);
  const pick = withProgressStore(harness.databasePath, database =>
    holdNextTicket(database, buildOrder)
  );

  if (pick.kind === 'none') {
    return `Nothing picked. ${pick.reason}`;
  }

  return `Stream ${pick.stream} takes ${describeTicket(pick.ticket.number, pick.ticket.title)}`;
}

export function holdNextTicket(database: DatabaseSync, buildOrder: BuildOrderTicket[]): TicketPick {
  return inTransaction(database, () => {
    const heldTickets = listHeldTickets(database);
    const pick = pickNextTicket(buildOrder, heldTickets);

    if (pick.kind === 'picked') {
      const { stream, ticket } = pick;
      holdTicket(database, { stream, ticketNumber: ticket.number, ticketTitle: ticket.title });
    }

    return pick;
  });
}

export function listStreams(harness: Harness): string {
  const heldTickets = withProgressStore(harness.databasePath, listHeldTickets);
  const lines = describeStreams(heldTickets);
  return lines.join('\n');
}

export async function freeStreamByNumber(
  harness: Harness,
  streamText: string | undefined
): Promise<string> {
  const stream = parseStreamNumber(streamText);

  if (stream === undefined) {
    throw new HarnessError(`Name a stream to free: ${listStreamChoices()}.`);
  }

  await endStreamSession(harness, stream);
  const held = withProgressStore(harness.databasePath, database => freeStream(database, stream));
  const before = held === undefined ? 'It held no ticket.' : `It held #${held.ticketNumber}.`;
  return `Stream ${stream} is free. ${before}`;
}

export async function printResult(run: () => Promise<string> | string): Promise<void> {
  try {
    const message = await run();
    process.stdout.write(`${message}\n`);
  } catch (error) {
    if (!(error instanceof HarnessError)) {
      throw error;
    }

    process.stderr.write(`${error.message}\n`);
    process.exitCode = FAILED_EXIT_CODE;
  }
}
