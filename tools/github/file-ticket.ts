import {
  addToBuildOrder,
  moveInBuildOrder,
  requireProjectTicket,
  setTicketStatus,
} from './build-order';
import type { GitHub } from './github-client';
import { TODO, type ProjectTicket, type Ticket } from './github.domain';
import { GitHubError } from './github.error';
import { createTicket, type NewTicket } from './tickets';

export async function fileTicket(
  github: GitHub,
  ticket: NewTicket,
  after: number
): Promise<Ticket> {
  const ticketBefore = await requireProjectTicket(github, after);
  const created = await createTicket(github, ticket);
  await placeTicket(github, created, ticketBefore);
  return created;
}

export async function placeTicket(
  github: GitHub,
  { id, number, url }: Ticket,
  ticketBefore: ProjectTicket
): Promise<void> {
  const { itemId, itemNodeId } = await explainStep(
    `#${number} is filed at ${url}, but it is not in the build order`,
    addToBuildOrder(github, id)
  );
  await explainStep(
    `#${number} is filed at ${url} and in the build order, but it is not ${TODO} or in its place`,
    setTicketStatus(github, itemId, TODO)
  );
  await explainStep(
    `#${number} is filed at ${url} as ${TODO}, but it is not in its place after #${ticketBefore.number}`,
    moveInBuildOrder(github, itemNodeId, ticketBefore.itemNodeId)
  );
}

async function explainStep<Result>(problem: string, step: Promise<Result>): Promise<Result> {
  try {
    return await step;
  } catch (error) {
    if (error instanceof GitHubError) {
      throw new GitHubError(`${problem}. ${error.message}`);
    }

    throw error;
  }
}
