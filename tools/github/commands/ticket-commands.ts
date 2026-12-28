import { listOpenProjectTickets, listProjectTickets } from '../build-order';
import { listComments } from '../comments';
import { sortInBuildOrder } from '../build-order.domain';
import type { GitHub } from '../github-client';
import type { ProjectTicket, Ticket } from '../github.domain';
import { closeTicket, editTicket, readTicket, reopenTicket, searchTickets } from '../tickets';
import {
  BODY_OPTION,
  FLAG_OPTION,
  hasFlag,
  LIST_OPTION,
  printLine,
  readBody,
  readChoice,
  readList,
  readNumber,
  readNumbers,
  readOption,
  readWord,
  TEXT_OPTION,
  type Command,
  type CommandInput,
  type CommandResult,
} from './command';
import { describeComment, describeTicket } from './descriptions';
import { showDeveloperItems, showDeveloperPost } from './developer-text';

const TICKET_NUMBER = 'the number of the ticket';
const NO_MILESTONE = 'none';
const EDIT_USAGE = [
  '<number> [--title <title>] [--body-file <file>] [--milestone <title>|none]',
  '[--add-label <label>...] [--remove-label <label>...]',
].join(' ');
export const ticketCommands: Command[] = [
  {
    name: 'tickets list',
    usage: '[--state open|closed|all] [--status <status>] [--milestone <title>] [--label <label>]',
    summary: 'List the tickets of the project, one milestone after another, with their statuses',
    options: {
      state: TEXT_OPTION,
      status: TEXT_OPTION,
      milestone: TEXT_OPTION,
      label: LIST_OPTION,
    },
    run: listTickets,
  },
  {
    name: 'tickets search',
    usage: '<text>',
    summary: 'List the tickets whose title, text, or comments hold the text',
    run: findTickets,
  },
  {
    name: 'tickets show',
    usage: '<number>... [--comments]',
    summary: 'Show one ticket or several',
    options: { comments: FLAG_OPTION },
    run: showTickets,
  },
  {
    name: 'tickets edit',
    usage: EDIT_USAGE,
    summary: 'Change a ticket',
    options: {
      ...BODY_OPTION,
      title: TEXT_OPTION,
      milestone: TEXT_OPTION,
      'add-label': LIST_OPTION,
      'remove-label': LIST_OPTION,
    },
    run: changeTicket,
  },
  {
    name: 'tickets close',
    usage: '<number> [--reason completed|not_planned]',
    summary: 'Close a ticket',
    options: { reason: TEXT_OPTION },
    run: closeOneTicket,
  },
  {
    name: 'tickets reopen',
    usage: '<number>',
    summary: 'Open a closed ticket again',
    run: reopenOneTicket,
  },
];

async function listTickets(github: GitHub, input: CommandInput): Promise<CommandResult> {
  const state = readChoice(input, 'state', ['open', 'closed', 'all']);
  const list = state === 'open' ? listOpenProjectTickets : listProjectTickets;
  const tickets = await list(github);
  const labels = readList(input, 'label');
  const wanted = tickets.filter(
    ticket =>
      (state !== 'closed' || !ticket.isOpen) &&
      isSameText(ticket.status, readOption(input, 'status')) &&
      isSameText(ticket.milestone, readOption(input, 'milestone')) &&
      labels.every(label => ticket.labels.includes(label))
  );
  const { lines, data } = showDeveloperItems(github, sortInBuildOrder(wanted), {
    kind: 'Tickets',
    describe: ticket => [describeTicket(ticket)],
  });
  return { lines, data: data.map(toListedTicket) };
}

async function findTickets(github: GitHub, { words }: CommandInput): Promise<CommandResult> {
  const text = readWord({ words: [words.join(' ')], values: {} }, 0, 'the text to look for');
  const tickets = await searchTickets(github, text);
  return showDeveloperItems(github, tickets, {
    kind: 'Tickets',
    describe: ticket => [describeTicket(ticket)],
  });
}

async function showTickets(github: GitHub, input: CommandInput): Promise<CommandResult> {
  const lines: string[] = [];
  const data: object[] = [];

  for (const number of readNumbers(input, TICKET_NUMBER)) {
    const ticket = await readTicket(github, number);
    const comments = hasFlag(input, 'comments') ? await listComments(github, number) : [];
    const shownTicket = showDeveloperPost(github, ticket, describeWholeTicket);
    const shownComments = showDeveloperItems(github, comments, {
      kind: 'Comments',
      describe: describeComment,
    });
    lines.push(...shownTicket.lines, ...shownComments.lines);
    data.push({ ...shownTicket.data, comments: shownComments.data });
  }

  return { lines, data };
}

async function changeTicket(github: GitHub, input: CommandInput): Promise<CommandResult> {
  const number = readNumber(input, 0, TICKET_NUMBER);
  const milestone = readOption(input, 'milestone');
  const ticket = await editTicket(github, number, {
    title: readOption(input, 'title'),
    body: await readBody(input),
    milestone: milestone === NO_MILESTONE ? null : milestone,
    addedLabels: readList(input, 'add-label'),
    removedLabels: readList(input, 'remove-label'),
  });
  return printChange(github, ticket, `Changed #${number}`);
}

async function closeOneTicket(github: GitHub, input: CommandInput): Promise<CommandResult> {
  const number = readNumber(input, 0, TICKET_NUMBER);
  const reason = readChoice(input, 'reason', ['completed', 'not_planned']);
  const ticket = await closeTicket(github, number, reason);
  return printChange(github, ticket, `Closed #${number}`);
}

async function reopenOneTicket(github: GitHub, input: CommandInput): Promise<CommandResult> {
  const number = readNumber(input, 0, TICKET_NUMBER);
  const ticket = await reopenTicket(github, number);
  return printChange(github, ticket, `Opened #${number} again`);
}

function describeWholeTicket(ticket: Ticket): string[] {
  return [describeTicket(ticket), ticket.url, '', ticket.body, ''];
}

function printChange(github: GitHub, ticket: Ticket, change: string): CommandResult {
  const { data } = showDeveloperPost(github, ticket, describeWholeTicket);
  return printLine(`${change}: ${ticket.url}`, data);
}

function isSameText(value: string | null, wanted: string | undefined): boolean {
  return wanted === undefined || value?.toLowerCase() === wanted.toLowerCase();
}

function toListedTicket(
  ticket: ProjectTicket
): Omit<ProjectTicket, 'itemId' | 'itemNodeId' | 'author' | 'isMilestoneOpen' | 'openBlockers'> {
  const { number, title, isOpen, status, milestone, labels } = ticket;
  return { number, title, isOpen, status, milestone, labels };
}
