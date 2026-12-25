import type { GitHub } from '../github-client';
import {
  listReviewThreads,
  replyToLineComment,
  setThreadsResolved,
  type ReviewThread,
} from '../review-threads';
import { listReviews, type Review } from '../reviews';
import {
  BODY_OPTION,
  FLAG_OPTION,
  hasFlag,
  printLine,
  readNumber,
  readNumbers,
  requireBody,
  type Command,
  type CommandInput,
  type CommandResult,
} from './command';
import { describeComment, joinParts } from './descriptions';
import { showOwnItems } from './own-text';

const PULL_NUMBER = 'the number of the pull request';
const COMMENT_ID = 'the id of a line comment';

export const reviewCommands: Command[] = [
  {
    name: 'reviews list',
    usage: '<pull request>',
    summary: 'Show the reviews of a pull request',
    run: showReviews,
  },
  {
    name: 'threads list',
    usage: '<pull request> [--unresolved]',
    summary: 'Show the line comments of a pull request in their threads',
    options: { unresolved: FLAG_OPTION },
    run: showThreads,
  },
  {
    name: 'threads reply',
    usage: '<pull request> <comment id> --body-file <file>',
    summary: 'Reply to a line comment',
    options: BODY_OPTION,
    run: replyInThread,
  },
  {
    name: 'threads resolve',
    usage: '<pull request> <comment id>...',
    summary: 'Mark the threads of line comments as resolved',
    run: resolveThreads,
  },
  {
    name: 'threads unresolve',
    usage: '<pull request> <comment id>...',
    summary: 'Mark the threads of line comments as not resolved',
    run: unresolveThreads,
  },
];

async function showReviews(github: GitHub, input: CommandInput): Promise<CommandResult> {
  const reviews = await listReviews(github, readNumber(input, 0, PULL_NUMBER));
  return showOwnItems(github, reviews, describeReview);
}

async function showThreads(github: GitHub, input: CommandInput): Promise<CommandResult> {
  const threads = await listReviewThreads(github, readNumber(input, 0, PULL_NUMBER));
  const wanted = hasFlag(input, 'unresolved')
    ? threads.filter(thread => !thread.isResolved)
    : threads;
  const shown = wanted.map(thread => showOwnThread(github, thread));
  return { lines: shown.flatMap(({ lines }) => lines), data: shown.flatMap(({ data }) => data) };
}

async function replyInThread(github: GitHub, input: CommandInput): Promise<CommandResult> {
  const number = readNumber(input, 0, PULL_NUMBER);
  const commentId = readNumber(input, 1, COMMENT_ID);
  const text = await requireBody(input);
  const url = await replyToLineComment(github, { number, commentId, text });
  return printLine(`Replied: ${url}`, { url });
}

async function resolveThreads(github: GitHub, input: CommandInput): Promise<CommandResult> {
  return changeThreads(github, input, true);
}

async function unresolveThreads(github: GitHub, input: CommandInput): Promise<CommandResult> {
  return changeThreads(github, input, false);
}

async function changeThreads(
  github: GitHub,
  input: CommandInput,
  isResolved: boolean
): Promise<CommandResult> {
  const number = readNumber(input, 0, PULL_NUMBER);
  const commentIds = readNumbers({ ...input, words: input.words.slice(1) }, COMMENT_ID);
  await setThreadsResolved(github, { number, commentIds, isResolved });
  const state = isResolved ? 'resolved' : 'not resolved';
  return printLine(`Marked as ${state}: ${commentIds.join(', ')}`, { commentIds, isResolved });
}

function describeReview({ id, author, state, postedAt, url, body }: Review): string[] {
  return [joinParts([`Review ${id}`, author, state, postedAt, url]), body, ''];
}

function showOwnThread(
  github: GitHub,
  thread: ReviewThread
): CommandResult & { data: ReviewThread[] } {
  const { lines, data: comments } = showOwnItems(github, thread.comments, describeComment);
  return comments.length === 0
    ? { lines, data: [] }
    : { lines: [describeThread(thread), ...lines], data: [{ ...thread, comments }] };
}

function describeThread({ isResolved, path, line }: ReviewThread): string {
  const place = line === null ? path : `${path}, line ${line}`;
  const state = isResolved ? 'resolved' : 'not resolved';
  return joinParts([place, state]);
}
