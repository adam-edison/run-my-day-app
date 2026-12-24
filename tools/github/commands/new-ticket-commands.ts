import { fileTicket } from '../file-ticket';
import type { GitHub } from '../github-client';
import { GitHubError } from '../github.error';
import { createTicket, type NewTicket } from '../tickets';
import {
  BODY_OPTION,
  LIST_OPTION,
  printLine,
  readList,
  readNumberOption,
  readOption,
  requireBody,
  requireOption,
  TEXT_OPTION,
  type Command,
  type CommandInput,
  type CommandResult,
} from './command';

const FILE_USAGE = [
  '--title <title> --body-file <file>',
  '--milestone <title> --label <label>... --after <number>',
].join(' ');
const NEW_TICKET_OPTIONS = {
  ...BODY_OPTION,
  title: TEXT_OPTION,
  milestone: TEXT_OPTION,
  label: LIST_OPTION,
};

export const newTicketCommands: Command[] = [
  {
    name: 'tickets file',
    usage: FILE_USAGE,
    summary: 'Create a ticket, set it to Todo, and put it in its place in the build order',
    options: { ...NEW_TICKET_OPTIONS, after: TEXT_OPTION },
    run: fileNewTicket,
  },
  {
    name: 'tickets create',
    usage: '--title <title> --body-file <file> [--milestone <title>] [--label <label>...]',
    summary: 'Create a ticket outside the build order',
    options: NEW_TICKET_OPTIONS,
    run: createNewTicket,
  },
];

async function fileNewTicket(github: GitHub, input: CommandInput): Promise<CommandResult> {
  const after = readNumberOption(input, 'after');
  requireOption(input, 'milestone');

  if (after === undefined || readList(input, 'label').length === 0) {
    throw new GitHubError('Give --label and --after');
  }

  const ticket = await fileTicket(github, await readNewTicket(input), after);
  return printLine(`Filed after #${after}: #${ticket.number} ${ticket.url}`, ticket);
}

async function createNewTicket(github: GitHub, input: CommandInput): Promise<CommandResult> {
  const ticket = await createTicket(github, await readNewTicket(input));
  return printLine(`Created #${ticket.number}: ${ticket.url}`, ticket);
}

async function readNewTicket(input: CommandInput): Promise<NewTicket> {
  return {
    title: requireOption(input, 'title'),
    body: await requireBody(input),
    milestone: readOption(input, 'milestone'),
    labels: readList(input, 'label'),
  };
}
