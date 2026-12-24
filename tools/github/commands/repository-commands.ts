import type { GitHub } from '../github-client';
import {
  createLabel,
  createMilestone,
  listBranches,
  listLabels,
  listMilestones,
  listReleases,
  readRequestLimits,
} from '../repository';
import {
  printLine,
  readOption,
  requireOption,
  TEXT_OPTION,
  type Command,
  type CommandInput,
  type CommandResult,
} from './command';
import { joinParts } from './descriptions';

const DEFAULT_LABEL_COLOR = 'ededed';

export const repositoryCommands: Command[] = [
  {
    name: 'milestones list',
    usage: '',
    summary: 'List the open milestones',
    run: showMilestones,
  },
  {
    name: 'milestones create',
    usage: '--title <title> [--description <text>]',
    summary: 'Create a milestone',
    options: { title: TEXT_OPTION, description: TEXT_OPTION },
    run: createOneMilestone,
  },
  {
    name: 'labels list',
    usage: '[--prefix <text>]',
    summary: 'List the labels, or only the ones that start with a text',
    options: { prefix: TEXT_OPTION },
    run: showLabels,
  },
  {
    name: 'labels create',
    usage: '--name <name> [--description <text>] [--color <hex>]',
    summary: 'Create a label',
    options: { name: TEXT_OPTION, description: TEXT_OPTION, color: TEXT_OPTION },
    run: createOneLabel,
  },
  {
    name: 'branches list',
    usage: '',
    summary: 'List the branches on GitHub',
    run: showBranches,
  },
  {
    name: 'releases list',
    usage: '',
    summary: 'List the releases',
    run: showReleases,
  },
  {
    name: 'limits show',
    usage: '',
    summary: 'Show how many requests are left for this hour',
    run: showLimits,
  },
];

async function showMilestones(github: GitHub): Promise<CommandResult> {
  const milestones = await listMilestones(github);
  const lines = milestones.map(({ title, openTickets, description }) =>
    joinParts([title, `${openTickets} open`, description])
  );
  return { lines, data: milestones };
}

async function createOneMilestone(github: GitHub, input: CommandInput): Promise<CommandResult> {
  const title = requireOption(input, 'title');
  const url = await createMilestone(github, title, readOption(input, 'description') ?? '');
  return printLine(`Created the milestone "${title}": ${url}`, { title, url });
}

async function showLabels(github: GitHub, input: CommandInput): Promise<CommandResult> {
  const prefix = readOption(input, 'prefix') ?? '';
  const labels = (await listLabels(github)).filter(({ name }) => name.startsWith(prefix));
  const lines = labels.map(({ name, description }) => joinParts([name, description]));
  return { lines, data: labels };
}

async function createOneLabel(github: GitHub, input: CommandInput): Promise<CommandResult> {
  const name = requireOption(input, 'name');
  const description = readOption(input, 'description') ?? '';
  const color = readOption(input, 'color') ?? DEFAULT_LABEL_COLOR;
  await createLabel(github, { name, description, color });
  return printLine(`Created the label "${name}"`, { name });
}

async function showBranches(github: GitHub): Promise<CommandResult> {
  const branches = await listBranches(github);
  return { lines: branches, data: branches };
}

async function showReleases(github: GitHub): Promise<CommandResult> {
  const releases = await listReleases(github);
  const lines = releases.map(({ tag, name, publishedAt }) =>
    joinParts([tag, name, publishedAt ?? 'not published'])
  );
  return { lines, data: releases };
}

async function showLimits(github: GitHub): Promise<CommandResult> {
  const limits = await readRequestLimits(github);
  const lines = limits.map(({ name, remaining, limit, resetsAt }) =>
    joinParts([name, `${remaining} of ${limit} left`, `new limit at ${resetsAt}`])
  );
  return { lines, data: limits };
}
