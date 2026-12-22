import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

import type { BuildOrderTicket, OutsideProgram } from './harness.domain';
import { HarnessError } from './harness.error';

const BUILD_ORDER_PROJECT = '4';
const PROJECT_OWNER = 'adam-edison';
const ITEM_LIMIT = '2000';
const OPEN_ISSUES_QUERY = 'is:issue is:open';
const CANNOT_READ = 'Cannot read the build order with gh';
const CHECK_SIGN_IN = 'Check the sign-in with: gh auth status';
const UNREADABLE_OUTPUT = 'the output is not the expected JSON';
const MILLISECONDS_PER_SECOND = 1000;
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
  const timeLimit = { timeout: gh.timeoutMilliseconds, killSignal: 'SIGKILL' as const };
  const options = { ...timeLimit, maxBuffer: Infinity };

  try {
    const { stdout } = await runFile(gh.path, [...listArgs, ...formatArgs], options);
    return stdout;
  } catch (error) {
    throw toReadFailure(error, gh);
  }
}

function toReadFailure(error: unknown, gh: OutsideProgram): HarnessError {
  const isTimeout = error instanceof Error && 'killed' in error && error.killed === true;

  if (!isTimeout) {
    return new HarnessError(`${CANNOT_READ}: the command failed. ${CHECK_SIGN_IN}`);
  }

  const seconds = gh.timeoutMilliseconds / MILLISECONDS_PER_SECOND;
  return new HarnessError(`${CANNOT_READ}: the command did not answer within ${seconds} seconds`);
}

function parseItems(output: string): ProjectItem[] {
  const parsed = parseJson(output);
  const items: unknown =
    typeof parsed === 'object' && parsed !== null ? Reflect.get(parsed, 'items') : undefined;

  if (!Array.isArray(items)) {
    throw new HarnessError(`${CANNOT_READ}: ${UNREADABLE_OUTPUT}`);
  }

  return items as ProjectItem[];
}

function parseJson(text: string): unknown {
  try {
    const parsed: unknown = JSON.parse(text);
    return parsed;
  } catch {
    throw new HarnessError(`${CANNOT_READ}: ${UNREADABLE_OUTPUT}`);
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
