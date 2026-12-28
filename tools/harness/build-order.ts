import { listOpenProjectTickets, setTicketStatus } from '../github/build-order';
import { IN_PROGRESS, type ProjectTicket } from '../github/github.domain';
import { editTicket } from '../github/tickets';
import type { Harness } from './harness.domain';
import { describeHarnessError, HarnessError } from './harness.error';

export async function readBuildOrder(harness: Harness): Promise<ProjectTicket[]> {
  try {
    return await listOpenProjectTickets(harness.github);
  } catch (error) {
    throw new HarnessError(`Cannot read the build order: ${describeHarnessError(error)}`);
  }
}

export async function setTicketsInProgress(
  harness: Harness,
  tickets: ProjectTicket[]
): Promise<string[]> {
  const waitingTickets = tickets.filter(ticket => ticket.status !== IN_PROGRESS);
  const lines: string[] = [];

  for (const ticket of waitingTickets) {
    const ticketLines = await setTicketInProgress(harness, ticket);
    lines.push(...ticketLines);
  }

  return lines;
}

export async function moveToMilestone(
  harness: Harness,
  { number }: ProjectTicket,
  milestone: string | null
): Promise<void> {
  try {
    await editTicket(harness.github, number, { milestone, addedLabels: [], removedLabels: [] });
  } catch (error) {
    const reason = describeHarnessError(error);
    const problem = `GitHub did not confirm the move of #${number} to the milestone "${milestone}"`;
    throw new HarnessError(`${problem}, so no stream took it. ${reason}`);
  }
}

async function setTicketInProgress(harness: Harness, ticket: ProjectTicket): Promise<string[]> {
  try {
    await setTicketStatus(harness.github, ticket.itemId, IN_PROGRESS);
    return [];
  } catch (error) {
    const reason = describeHarnessError(error);
    const problem = `#${ticket.number} was not set to ${IN_PROGRESS}`;
    return [`${problem}. The stream's session sets it later. ${reason}`];
  }
}
