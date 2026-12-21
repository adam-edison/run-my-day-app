import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

import type { BuildOrderTicket, OutsideProgram } from './harness.domain';
import { HarnessError } from './harness.error';

const BUILD_ORDER_PROJECT = '4';
const PROJECT_OWNER = 'adam-edison';
const ITEM_LIMIT = '2000';
const OPEN_ISSUES_QUERY = 'is:issue is:open';
const UNREADABLE_OUTPUT = 'the output is not the expected JSON';
const runFile = promisify(execFile);

interface ProjectItem {
  content?: { number?: unknown; title?: unknown; type?: unknown };
  status?: unknown;
  milestone?: { title?: unknown } | null;
  labels?: unknown;
}

export async function readBuildOrder(gh: OutsideProgram): Promise<BuildOrderTicket[]> {
  const output = await fetchProjectItems(gh);
  const items = parseItems(output);
  const issues = items.filter(item => item.content?.type === 'Issue');
  return issues.map(toTicket);
}

async function fetchProjectItems(gh: OutsideProgram): Promise<string> {
  const listArgs = ['project', 'item-list', BUILD_ORDER_PROJECT, '--owner', PROJECT_OWNER];
  const formatArgs = ['--limit', ITEM_LIMIT, '--format', 'json', '--query', OPEN_ISSUES_QUERY];
  const options = { timeout: gh.timeoutMilliseconds, killSignal: 'SIGKILL' as const };

  try {
    const { stdout } = await runFile(gh.path, [...listArgs, ...formatArgs], options);
    return stdout;
  } catch {
    throw new HarnessError('Cannot read the build order with gh: the command failed');
  }
}

function parseItems(output: string): ProjectItem[] {
  const parsed = parseJson(output);
  const items: unknown =
    typeof parsed === 'object' && parsed !== null ? Reflect.get(parsed, 'items') : undefined;

  if (!Array.isArray(items)) {
    throw new HarnessError(`Cannot read the build order with gh: ${UNREADABLE_OUTPUT}`);
  }

  return items as ProjectItem[];
}

function parseJson(text: string): unknown {
  try {
    const parsed: unknown = JSON.parse(text);
    return parsed;
  } catch {
    throw new HarnessError(`Cannot read the build order with gh: ${UNREADABLE_OUTPUT}`);
  }
}

function toTicket(item: ProjectItem): BuildOrderTicket {
  const milestoneTitle = item.milestone?.title;
  const labels = Array.isArray(item.labels) ? item.labels : [];
  return {
    number: Number(item.content?.number),
    title: String(item.content?.title ?? ''),
    status: String(item.status ?? ''),
    milestone: typeof milestoneTitle === 'string' && milestoneTitle !== '' ? milestoneTitle : null,
    labels: labels.filter(label => typeof label === 'string'),
  };
}
