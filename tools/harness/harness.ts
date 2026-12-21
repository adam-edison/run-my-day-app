import { readBuildOrder } from './build-order';
import {
  describeStreams,
  parseStreamNumber,
  pickNextTicket,
  STREAM_NUMBERS,
  type OutsideProgram,
} from './harness.domain';
import { HarnessError } from './harness.error';
import { freeStream, holdTicket, listHeldTickets, openProgressStore } from './progress-store';

export interface Harness {
  databasePath: string;
  gh: OutsideProgram;
}

export async function pickTicketForFreeStream(harness: Harness): Promise<string> {
  const database = openProgressStore(harness.databasePath);

  try {
    const heldTickets = listHeldTickets(database);
    const buildOrder = await readBuildOrder(harness.gh);
    const pick = pickNextTicket(buildOrder, heldTickets);

    if (pick.kind === 'none') {
      return `Nothing picked. ${pick.reason}`;
    }

    const { stream, ticket } = pick;
    holdTicket(database, { stream, ticketNumber: ticket.number, ticketTitle: ticket.title });
    return `Stream ${stream} takes #${ticket.number}: ${ticket.title}`;
  } finally {
    database.close();
  }
}

export function listStreams(harness: Harness): string {
  const database = openProgressStore(harness.databasePath);

  try {
    const heldTickets = listHeldTickets(database);
    const lines = describeStreams(heldTickets);
    return lines.join('\n');
  } finally {
    database.close();
  }
}

export function freeStreamByNumber(harness: Harness, streamText: string | undefined): string {
  const stream = parseStreamNumber(streamText);

  if (stream === undefined) {
    const streams = STREAM_NUMBERS.join(', ');
    throw new HarnessError(`Give the stream to free as one of ${streams}.`);
  }

  const database = openProgressStore(harness.databasePath);

  try {
    const held = freeStream(database, stream);
    const before = held === undefined ? 'It held no ticket.' : `It held #${held.ticketNumber}.`;
    return `Stream ${stream} is free. ${before}`;
  } finally {
    database.close();
  }
}
