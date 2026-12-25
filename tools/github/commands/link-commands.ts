import type { GitHub } from '../github-client';
import {
  addBlocker,
  addSubTicket,
  listSubTickets,
  readBlockers,
  removeBlocker,
  removeSubTicket,
} from '../ticket-links';
import {
  printLine,
  readNumber,
  type Command,
  type CommandInput,
  type CommandResult,
} from './command';
import { describeTicket } from './descriptions';
import { showDeveloperItems } from './developer-text';

const TICKET_NUMBER = 'the number of the ticket';
const SUB_TICKET_NUMBER = 'the number of the sub-ticket';
const BLOCKER_NUMBER = 'the number of the ticket that blocks it';

export const linkCommands: Command[] = [
  {
    name: 'sub-tickets list',
    usage: '<ticket>',
    summary: 'List the sub-tickets of a ticket',
    run: showSubTickets,
  },
  {
    name: 'sub-tickets add',
    usage: '<ticket> <sub-ticket>',
    summary: 'Make a ticket a sub-ticket of another',
    run: addOneSubTicket,
  },
  {
    name: 'sub-tickets remove',
    usage: '<ticket> <sub-ticket>',
    summary: 'Take a sub-ticket out of a ticket',
    run: removeOneSubTicket,
  },
  {
    name: 'blockers list',
    usage: '<ticket>',
    summary: 'List the tickets that block a ticket, and the ones that it blocks',
    run: showBlockers,
  },
  {
    name: 'blockers add',
    usage: '<ticket> <blocking ticket>',
    summary: 'Say that a ticket blocks another',
    run: addOneBlocker,
  },
  {
    name: 'blockers remove',
    usage: '<ticket> <blocking ticket>',
    summary: 'Say that a ticket no longer blocks another',
    run: removeOneBlocker,
  },
];

async function showSubTickets(github: GitHub, input: CommandInput): Promise<CommandResult> {
  const tickets = await listSubTickets(github, readNumber(input, 0, TICKET_NUMBER));
  return showDeveloperItems(github, tickets, {
    kind: 'Tickets',
    describe: ticket => [describeTicket(ticket)],
  });
}

async function addOneSubTicket(github: GitHub, input: CommandInput): Promise<CommandResult> {
  const parent = readNumber(input, 0, TICKET_NUMBER);
  const child = readNumber(input, 1, SUB_TICKET_NUMBER);
  await addSubTicket(github, parent, child);
  return printLine(`#${child} is a sub-ticket of #${parent}`, { parent, child });
}

async function removeOneSubTicket(github: GitHub, input: CommandInput): Promise<CommandResult> {
  const parent = readNumber(input, 0, TICKET_NUMBER);
  const child = readNumber(input, 1, SUB_TICKET_NUMBER);
  await removeSubTicket(github, parent, child);
  return printLine(`#${child} is no longer a sub-ticket of #${parent}`, { parent, child });
}

async function showBlockers(github: GitHub, input: CommandInput): Promise<CommandResult> {
  const blockers = await readBlockers(github, readNumber(input, 0, TICKET_NUMBER));
  const blockedBy = showDeveloperItems(github, blockers.blockedBy, {
    kind: 'Blocking tickets',
    describe: ticket => [`Blocked by ${describeTicket(ticket)}`],
  });
  const blocks = showDeveloperItems(github, blockers.blocks, {
    kind: 'Blocked tickets',
    describe: ticket => [`Blocks ${describeTicket(ticket)}`],
  });
  return {
    lines: [...blockedBy.lines, ...blocks.lines],
    data: { blockedBy: blockedBy.data, blocks: blocks.data },
  };
}

async function addOneBlocker(github: GitHub, input: CommandInput): Promise<CommandResult> {
  const ticket = readNumber(input, 0, TICKET_NUMBER);
  const blocker = readNumber(input, 1, BLOCKER_NUMBER);
  await addBlocker(github, ticket, blocker);
  return printLine(`#${blocker} blocks #${ticket}`, { ticket, blocker });
}

async function removeOneBlocker(github: GitHub, input: CommandInput): Promise<CommandResult> {
  const ticket = readNumber(input, 0, TICKET_NUMBER);
  const blocker = readNumber(input, 1, BLOCKER_NUMBER);
  await removeBlocker(github, ticket, blocker);
  return printLine(`#${blocker} no longer blocks #${ticket}`, { ticket, blocker });
}
