import { freeStreamByNumber } from './harness';
import type { Harness, HeldTicket } from './harness.domain';
import { describeHarnessError } from './harness.error';
import { findOwnStream } from './place-store';
import type { TicketStates } from './ticket-states';

const FREE_COMMAND = 'node_modules/.bin/tsx tools/harness/run-harness-free.script.ts';

export async function freeFinishedStreams(
  harness: Harness,
  ticketStates: TicketStates,
  heldTickets: HeldTicket[]
): Promise<string[]> {
  const ownStream = findOwnStream(harness);
  const finished = heldTickets.filter(held => ticketStates.get(held.ticketNumber) === 'closed');
  const lines: string[] = [];

  for (const { stream, ticketNumber } of finished) {
    if (stream === ownStream) {
      lines.push(
        `Stream ${stream} still holds #${ticketNumber}, which is closed. ` +
          `Freeing it ends this session. To free it, run: ${FREE_COMMAND} ${stream}`
      );
    } else {
      lines.push(await freeFinishedStream(harness, stream));
    }
  }

  return lines;
}

async function freeFinishedStream(harness: Harness, stream: number): Promise<string> {
  try {
    return await freeStreamByNumber(harness, String(stream));
  } catch (error) {
    return `Stream ${stream} was not freed. ${describeHarnessError(error)}`;
  }
}
