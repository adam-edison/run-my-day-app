import type { GitHub } from '../github/github-client';
import { GitHubError } from '../github/github.error';
import { readTicketNumber } from '../github/ticket-branch.domain';
import { readTicket } from '../github/tickets';

const MISSING_STATUSES = [404, 410];

type TicketState = 'open' | 'closed' | 'missing';

export type TicketStates = Map<number, TicketState>;

export async function readTicketStates(
  github: GitHub,
  numbers: (number | undefined)[]
): Promise<TicketStates> {
  const known = numbers.filter(number => number !== undefined);
  const uniqueNumbers = [...new Set(known)];
  const entries = uniqueNumbers.map(
    async number => [number, await readTicketState(github, number)] as const
  );
  return new Map(await Promise.all(entries));
}

export function readBranchTicketState(
  ticketStates: TicketStates,
  branch: string
): TicketState | undefined {
  const number = readTicketNumber(branch);
  return number === undefined ? undefined : ticketStates.get(number);
}

async function readTicketState(github: GitHub, number: number): Promise<TicketState> {
  try {
    const { isOpen } = await readTicket(github, number);
    return isOpen ? 'open' : 'closed';
  } catch (error) {
    if (error instanceof GitHubError && MISSING_STATUSES.includes(error.status ?? 0)) {
      return 'missing';
    }

    throw error;
  }
}
