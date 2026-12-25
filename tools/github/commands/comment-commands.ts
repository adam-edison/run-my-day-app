import { addComment, editComment, listComments } from '../comments';
import type { GitHub } from '../github-client';
import { changeWorkingComment, readWorkingComment } from '../working-comment';
import {
  BODY_OPTION,
  printLine,
  readNumber,
  readOption,
  requireBody,
  requireOption,
  TEXT_OPTION,
  type Command,
  type CommandInput,
  type CommandResult,
} from './command';
import { describeComment } from './descriptions';
import { showDeveloperItems } from './developer-text';

const TICKET_NUMBER = 'the number of the ticket';
const POST_NUMBER = 'the number of the ticket or pull request';
const SECTION_OPTIONS = { ...BODY_OPTION, section: TEXT_OPTION };

export const commentCommands: Command[] = [
  {
    name: 'comments list',
    usage: '<number>',
    summary: 'Show the comments of a ticket or pull request',
    run: showComments,
  },
  {
    name: 'comments add',
    usage: '<number> --body-file <file>',
    summary: 'Comment on a ticket or pull request',
    options: BODY_OPTION,
    run: addOneComment,
  },
  {
    name: 'comments edit',
    usage: '<comment id> --body-file <file>',
    summary: 'Replace the text of a comment',
    options: BODY_OPTION,
    run: editOneComment,
  },
  {
    name: 'working-comment show',
    usage: '<number> [--section <name>]',
    summary: "Show a ticket's working comment, or one section of it",
    options: { section: TEXT_OPTION },
    run: showWorkingComment,
  },
  {
    name: 'working-comment set',
    usage: '<number> --section <name> --body-file <file>',
    summary: 'Replace one section of the working comment, or create it',
    options: SECTION_OPTIONS,
    run: setSection,
  },
  {
    name: 'working-comment add',
    usage: '<number> --section <name> --body-file <file>',
    summary: 'Add text to the end of one section of the working comment',
    options: SECTION_OPTIONS,
    run: extendSection,
  },
];

async function showComments(github: GitHub, input: CommandInput): Promise<CommandResult> {
  const comments = await listComments(github, readNumber(input, 0, POST_NUMBER));
  return showDeveloperItems(github, comments, { kind: 'Comments', describe: describeComment });
}

async function addOneComment(github: GitHub, input: CommandInput): Promise<CommandResult> {
  const number = readNumber(input, 0, POST_NUMBER);
  const comment = await addComment(github, number, await requireBody(input));
  return printLine(`Commented on #${number}: ${comment.url}`, comment);
}

async function editOneComment(github: GitHub, input: CommandInput): Promise<CommandResult> {
  const commentId = readNumber(input, 0, 'the id of the comment');
  const comment = await editComment(github, commentId, await requireBody(input));
  return printLine(`Changed the comment: ${comment.url}`, comment);
}

async function showWorkingComment(github: GitHub, input: CommandInput): Promise<CommandResult> {
  const number = readNumber(input, 0, TICKET_NUMBER);
  const text = await readWorkingComment(github, number, readOption(input, 'section'));
  return printLine(text, { text });
}

async function setSection(github: GitHub, input: CommandInput): Promise<CommandResult> {
  return saveSection(github, input, false);
}

async function extendSection(github: GitHub, input: CommandInput): Promise<CommandResult> {
  return saveSection(github, input, true);
}

async function saveSection(
  github: GitHub,
  input: CommandInput,
  isAddition: boolean
): Promise<CommandResult> {
  const number = readNumber(input, 0, TICKET_NUMBER);
  const section = requireOption(input, 'section');
  const text = await requireBody(input);
  const url = await changeWorkingComment(github, number, { section, text, isAddition });
  return printLine(`Saved "${section}" of #${number}: ${url}`, { url });
}
