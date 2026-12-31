import { parseArgs } from 'node:util';

import type { GitHub } from '../github-client';
import { GitHubError } from '../github.error';
import { buildOrderCommands } from './build-order-commands';
import { checkCommands } from './check-commands';
import { FLAG_OPTION, type CheckText, type Command, type CommandInput } from './command';
import { commentCommands } from './comment-commands';
import { linkCommands } from './link-commands';
import { newTicketCommands } from './new-ticket-commands';
import { pullCommands } from './pull-commands';
import { repositoryCommands } from './repository-commands';
import { reviewCommands } from './review-commands';
import { ticketCommands } from './ticket-commands';

const HELP_WORDS = ['help', '--help', '-h'];
const NAME_LENGTH = 2;

const commands: Command[] = [
  ...ticketCommands,
  ...newTicketCommands,
  ...commentCommands,
  ...linkCommands,
  ...buildOrderCommands,
  ...pullCommands,
  ...reviewCommands,
  ...checkCommands,
  ...repositoryCommands,
];

export async function runCommand(
  github: GitHub,
  commandArgs: string[],
  checkText: CheckText = () => Promise.resolve(undefined)
): Promise<string> {
  const [group] = commandArgs;

  if (group === undefined || HELP_WORDS.includes(group)) {
    return describeCommands(commands);
  }

  const name = commandArgs.slice(0, NAME_LENGTH).join(' ');
  const command = commands.find(listed => listed.name === name);

  if (command === undefined) {
    const related = commands.filter(listed => listed.name.startsWith(`${group} `));
    const known = describeCommands(related.length === 0 ? commands : related);
    throw new GitHubError(`There is no command "${name}". Use one of these:\n${known}`);
  }

  const input = { ...readInput(command, commandArgs.slice(NAME_LENGTH)), checkText };
  const { lines, data } = await command.run(github, input);
  return input.values.json === true ? JSON.stringify(data) : lines.join('\n').trimEnd();
}

function readInput(command: Command, commandArgs: string[]): Omit<CommandInput, 'checkText'> {
  try {
    const { values, positionals } = parseArgs({
      args: commandArgs,
      allowPositionals: true,
      options: { ...command.options, json: FLAG_OPTION },
    });
    return { values, words: positionals };
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    throw new GitHubError(`${reason}\nUsage: ${describeUsage(command)}`);
  }
}

function describeCommands(listed: Command[]): string {
  return listed.map(command => `${describeUsage(command)}\n  ${command.summary}`).join('\n');
}

function describeUsage({ name, usage }: Command): string {
  return `${name} ${usage}`.trimEnd();
}
