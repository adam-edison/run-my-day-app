import {
  addToBuildOrder,
  listOpenProjectTickets,
  moveInBuildOrder,
  requireProjectTicket,
  requireStatusOption,
  setTicketStatus,
} from '../build-order';
import { sortInBuildOrder } from '../build-order.domain';
import type { GitHub } from '../github-client';
import { IN_PROGRESS, TODO } from '../github.domain';
import { readTicket } from '../tickets';
import {
  printLine,
  readNumber,
  readNumberOption,
  readOption,
  readWord,
  TEXT_OPTION,
  type Command,
  type CommandInput,
  type CommandResult,
} from './command';
import { describeTicket } from './descriptions';
import { showDeveloperItems } from './developer-text';

const TICKET_NUMBER = 'the number of the ticket';

export const buildOrderCommands: Command[] = [
  {
    name: 'build-order next',
    usage: '',
    summary: 'List the In Progress and Todo tickets, one milestone after another',
    run: showNextTickets,
  },
  {
    name: 'build-order add',
    usage: '<number> [--status <status>] [--after <number>]',
    summary: 'Add a ticket to the build order, as Todo unless you name another status',
    options: { status: TEXT_OPTION, after: TEXT_OPTION },
    run: addTicket,
  },
  {
    name: 'build-order set-status',
    usage: '<number> <status>',
    summary: 'Set the status of a ticket',
    run: changeStatus,
  },
  {
    name: 'build-order move',
    usage: '<number> [--after <number>]',
    summary: 'Move a ticket after another one, or to the top',
    options: { after: TEXT_OPTION },
    run: moveTicket,
  },
];

async function showNextTickets(github: GitHub): Promise<CommandResult> {
  const tickets = await listOpenProjectTickets(github);
  const waiting = tickets.filter(({ status }) => status === IN_PROGRESS || status === TODO);
  return showDeveloperItems(github, sortInBuildOrder(waiting), {
    kind: 'Tickets',
    describe: ticket => [describeTicket(ticket)],
  });
}

async function addTicket(github: GitHub, input: CommandInput): Promise<CommandResult> {
  const number = readNumber(input, 0, TICKET_NUMBER);
  const status = readOption(input, 'status') ?? TODO;
  const after = readNumberOption(input, 'after');
  requireStatusOption(github, status);
  const ticketBefore = after === undefined ? undefined : await requireProjectTicket(github, after);
  const { id } = await readTicket(github, number);
  const { itemId, itemNodeId } = await addToBuildOrder(github, id);
  await setTicketStatus(github, itemId, status);

  if (ticketBefore !== undefined) {
    await moveInBuildOrder(github, itemNodeId, ticketBefore.itemNodeId);
  }

  const place = after === undefined ? '' : ` after #${after}`;
  return printLine(`#${number} is in the build order${place} as ${status}`, { number, status });
}

async function changeStatus(github: GitHub, input: CommandInput): Promise<CommandResult> {
  const number = readNumber(input, 0, TICKET_NUMBER);
  const status = readWord(input, 1, 'the new status');
  const { itemId } = await requireProjectTicket(github, number);
  await setTicketStatus(github, itemId, status);
  return printLine(`#${number} is ${status}`, { number, status });
}

async function moveTicket(github: GitHub, input: CommandInput): Promise<CommandResult> {
  const number = readNumber(input, 0, TICKET_NUMBER);
  const after = readNumberOption(input, 'after');
  const { itemNodeId } = await requireProjectTicket(github, number);
  const ticketBefore = after === undefined ? undefined : await requireProjectTicket(github, after);
  await moveInBuildOrder(github, itemNodeId, ticketBefore?.itemNodeId ?? null);
  const place = after === undefined ? 'at the top of the build order' : `after #${after}`;
  return printLine(`#${number} is ${place}`, { number, after: after ?? null });
}
