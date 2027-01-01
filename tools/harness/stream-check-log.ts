import { fileFlakyTests } from './flaky-tickets';
import { restartPage } from './hand-tests/page-program';
import type { Harness } from './harness.domain';
import { isExpectedError } from './harness.error';
import { checkStreams } from './stream-check';

export async function checkStreamsForLog(harness: Harness): Promise<string> {
  const streamLines = await listCheckLines(() => checkPageAndStreams(harness));
  const flakyTestLines = await listCheckLines(() => fileFlakyTests(harness));
  const lines = [...streamLines, ...flakyTestLines];
  return writeLogLines(lines);
}

export function writeLogLines(lines: string[]): string {
  const time = new Date().toISOString();
  return lines.map(line => `${time} ${line}\n`).join('');
}

async function checkPageAndStreams(harness: Harness): Promise<string[]> {
  const pageLines = await restartPage(harness);
  const lines = await checkStreams(harness);
  return [...pageLines, ...lines];
}

async function listCheckLines(check: () => Promise<string[]>): Promise<string[]> {
  try {
    return await check();
  } catch (error) {
    return [describeCheckFailure(error)];
  }
}

function describeCheckFailure(error: unknown): string {
  if (isExpectedError(error)) {
    return `The check failed: ${error.message}`;
  }

  const details = error instanceof Error ? error.stack : String(error);
  return `The check failed unexpectedly: ${details}`;
}
