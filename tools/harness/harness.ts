import { readBuildOrder } from './build-order';
import {
  describeStreams,
  describeTicket,
  listStreamChoices,
  parseStreamNumber,
  pickNextTicket,
  type Harness,
} from './harness.domain';
import { HarnessError } from './harness.error';
import {
  freeStream,
  holdTicket,
  inTransaction,
  listHeldTickets,
  openProgressStore,
} from './progress-store';

const FAILED_EXIT_CODE = 1;

export async function pickTicketForFreeStream(harness: Harness): Promise<string> {
  const buildOrder = await readBuildOrder(harness.gh);
  const database = openProgressStore(harness.databasePath);

  try {
    return inTransaction(database, () => {
      const pick = pickNextTicket(buildOrder, listHeldTickets(database));

      if (pick.kind === 'none') {
        return `Nothing picked. ${pick.reason}`;
      }

      const { stream, ticket } = pick;
      holdTicket(database, { stream, ticketNumber: ticket.number, ticketTitle: ticket.title });
      return `Stream ${stream} takes ${describeTicket(ticket.number, ticket.title)}`;
    });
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
    throw new HarnessError(`Name a stream to free: ${listStreamChoices()}.`);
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
