import type { Harness } from './harness.domain';
import { HarnessError } from './harness.error';
import { runOutsideProgram } from './outside-program';

const REPOSITORY_PATH = 'repos/{owner}/{repo}';
const UNREADABLE = 'Cannot read the answer from GitHub';

export type ApiRecord = Record<string, unknown>;

export async function readApiRecord(harness: Harness, path: string): Promise<ApiRecord> {
  const parsed = await runApi(harness, [toEndpoint(path)]);

  if (!isRecord(parsed)) {
    throw new HarnessError(`${UNREADABLE}: ${path || 'the repository'} is not a JSON object`);
  }

  return parsed;
}

export async function readApiPage(harness: Harness, path: string): Promise<ApiRecord[]> {
  const parsed = await runApi(harness, [toEndpoint(path)]);
  return toRecords(parsed, path);
}

export async function readApiList(harness: Harness, path: string): Promise<ApiRecord[]> {
  return readEndpointList(harness, toEndpoint(path));
}

export async function readEndpointList(harness: Harness, endpoint: string): Promise<ApiRecord[]> {
  const parsed = await runApi(harness, [endpoint, '--paginate', '--slurp']);
  const pages = Array.isArray(parsed) ? (parsed as unknown[]) : undefined;

  if (pages === undefined) {
    throw new HarnessError(`${UNREADABLE}: ${endpoint} is not a JSON list`);
  }

  return pages.flatMap(page => toRecords(page, endpoint));
}

export async function postApiBody(
  harness: Harness,
  path: string,
  body: string
): Promise<ApiRecord> {
  const parsed = await runApi(harness, [
    toEndpoint(path),
    '--method',
    'POST',
    '-f',
    `body=${body}`,
  ]);

  if (!isRecord(parsed)) {
    throw new HarnessError(`${UNREADABLE}: ${path} is not a JSON object`);
  }

  return parsed;
}

export async function changeProjectItem(
  harness: Harness,
  itemEndpoint: string,
  field: { id: number; value: string }
): Promise<void> {
  const fieldArgs = ['-F', `fields[][id]=${field.id}`, '-f', `fields[][value]=${field.value}`];
  await runApi(harness, [itemEndpoint, '--method', 'PATCH', ...fieldArgs]);
}

export function isRecord(value: unknown): value is ApiRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

async function runApi(harness: Harness, apiArgs: string[]): Promise<unknown> {
  const output = await runOutsideProgram(harness.gh, ['api', ...apiArgs], harness.repositoryFolder);

  try {
    const parsed: unknown = JSON.parse(output);
    return parsed;
  } catch {
    throw new HarnessError(`${UNREADABLE}: gh api ${apiArgs[0]} did not print JSON`);
  }
}

function toEndpoint(path: string): string {
  return path === '' ? REPOSITORY_PATH : `${REPOSITORY_PATH}/${path}`;
}

function toRecords(parsed: unknown, path: string): ApiRecord[] {
  if (!Array.isArray(parsed)) {
    throw new HarnessError(`${UNREADABLE}: ${path} is not a JSON list`);
  }

  return (parsed as unknown[]).filter(isRecord);
}
