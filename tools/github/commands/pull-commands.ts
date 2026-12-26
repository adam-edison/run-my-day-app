import { listComments } from '../comments';
import type { GitHub } from '../github-client';
import {
  describeMerge,
  editPullRequest,
  listChangedFiles,
  listPullRequests,
  markPullRequestReady,
  openPullRequest,
  readDiff,
  readPullRequest,
  type PullRequest,
} from '../pull-requests';
import { namePullRequest } from '../ticket-branch.domain';
import {
  BODY_OPTION,
  FLAG_OPTION,
  hasFlag,
  printLine,
  readBody,
  readChoice,
  readNumber,
  readOption,
  requireBody,
  requireOption,
  TEXT_OPTION,
  type Command,
  type CommandInput,
  type CommandResult,
} from './command';
import { describeComment, joinParts } from './descriptions';
import { isByDeveloper, showDeveloperItems, showDeveloperPost } from './developer-text';

const PULL_NUMBER = 'the number of the pull request';

export const pullCommands: Command[] = [
  {
    name: 'pulls list',
    usage: '[--state open|closed|all] [--branch <branch>]',
    summary: 'List pull requests, the newest first',
    options: { state: TEXT_OPTION, branch: TEXT_OPTION },
    run: showPulls,
  },
  {
    name: 'pulls show',
    usage: '<number> [--comments]',
    summary: 'Show one pull request',
    options: { comments: FLAG_OPTION },
    run: showPull,
  },
  {
    name: 'pulls open',
    usage: '--branch <branch> --title <title> --body-file <file> [--draft]',
    summary: 'Open a pull request into the default branch, with any ticket number in its title',
    options: { ...BODY_OPTION, branch: TEXT_OPTION, title: TEXT_OPTION, draft: FLAG_OPTION },
    run: openPull,
  },
  {
    name: 'pulls edit',
    usage: '<number> [--title <title>] [--body-file <file>]',
    summary: 'Change the title or the description of a pull request',
    options: { ...BODY_OPTION, title: TEXT_OPTION },
    run: editPull,
  },
  {
    name: 'pulls close',
    usage: '<number>',
    summary: 'Close a pull request without a merge',
    run: closePull,
  },
  {
    name: 'pulls ready',
    usage: '<number>',
    summary: 'Mark a draft as ready for review',
    run: markReady,
  },
  {
    name: 'pulls can-merge',
    usage: '<number>',
    summary: 'Say whether a pull request can merge',
    run: showMerge,
  },
  {
    name: 'pulls files',
    usage: '<number>',
    summary: 'List the changed files of a pull request',
    run: showFiles,
  },
  {
    name: 'pulls diff',
    usage: '<number>',
    summary: 'Show the full diff of a pull request',
    run: showDiff,
  },
];

async function showPulls(github: GitHub, input: CommandInput): Promise<CommandResult> {
  const state = readChoice(input, 'state', ['open', 'closed', 'all']);
  const pulls = await listPullRequests(github, { state, branch: readOption(input, 'branch') });
  return showDeveloperItems(github, pulls, {
    kind: 'Pull requests',
    describe: pull => [describePull(pull)],
  });
}

async function showPull(github: GitHub, input: CommandInput): Promise<CommandResult> {
  const number = readNumber(input, 0, PULL_NUMBER);
  const pull = await readPullRequest(github, number);
  const comments = hasFlag(input, 'comments') ? await listComments(github, number) : [];
  const shownPull = showDeveloperPost(github, pull, describeWholePull);
  const shownComments = showDeveloperItems(github, comments, {
    kind: 'Comments',
    describe: describeComment,
  });
  return {
    lines: [...shownPull.lines, ...shownComments.lines],
    data: { ...shownPull.data, comments: shownComments.data },
  };
}

async function openPull(github: GitHub, input: CommandInput): Promise<CommandResult> {
  const branch = requireOption(input, 'branch');
  const pull = await openPullRequest(github, {
    title: namePullRequest(branch, requireOption(input, 'title')),
    branch,
    body: await requireBody(input),
    isDraft: hasFlag(input, 'draft'),
  });
  return printLine(`Opened pull request #${pull.number}: ${pull.url}`, pull);
}

async function editPull(github: GitHub, input: CommandInput): Promise<CommandResult> {
  const number = readNumber(input, 0, PULL_NUMBER);
  const title = readOption(input, 'title');
  const body = await readBody(input);
  const pull = await editPullRequest(github, number, {
    ...(title === undefined ? {} : { title }),
    ...(body === undefined ? {} : { body }),
  });
  return printChange(github, pull, 'Changed');
}

async function closePull(github: GitHub, input: CommandInput): Promise<CommandResult> {
  const number = readNumber(input, 0, PULL_NUMBER);
  const pull = await editPullRequest(github, number, { state: 'closed' });
  return printChange(github, pull, 'Closed');
}

async function markReady(github: GitHub, input: CommandInput): Promise<CommandResult> {
  const number = readNumber(input, 0, PULL_NUMBER);
  const { url } = await markPullRequestReady(github, number);
  return printLine(`Pull request #${number} is ready for review: ${url}`, { number, url });
}

async function showMerge(github: GitHub, input: CommandInput): Promise<CommandResult> {
  const answer = await describeMerge(github, readNumber(input, 0, PULL_NUMBER));
  return printLine(answer, { answer });
}

async function showFiles(github: GitHub, input: CommandInput): Promise<CommandResult> {
  return showDeveloperChanges(github, input, async number => {
    const files = await listChangedFiles(github, number);
    const lines = files.map(({ path, status, added, removed }) =>
      joinParts([path, status, `+${added} -${removed}`])
    );
    return { lines, data: files };
  });
}

async function showDiff(github: GitHub, input: CommandInput): Promise<CommandResult> {
  return showDeveloperChanges(github, input, async number => {
    const diff = await readDiff(github, number);
    return printLine(diff.trimEnd(), { diff });
  });
}

async function showDeveloperChanges(
  github: GitHub,
  input: CommandInput,
  show: (number: number) => Promise<CommandResult>
): Promise<CommandResult> {
  const pull = await readPullRequest(github, readNumber(input, 0, PULL_NUMBER));
  return isByDeveloper(github, pull)
    ? show(pull.number)
    : showDeveloperPost(github, pull, describeWholePull);
}

function printChange(github: GitHub, pull: PullRequest, change: string): CommandResult {
  const { data } = showDeveloperPost(github, pull, describeWholePull);
  return printLine(`${change} pull request #${pull.number}: ${pull.url}`, data);
}

function describeWholePull(pull: PullRequest): string[] {
  return [describePull(pull), pull.url, '', pull.body, ''];
}

function describePull({ number, state, branch, title }: PullRequest): string {
  return joinParts([`#${number}`, state, branch, title]);
}
