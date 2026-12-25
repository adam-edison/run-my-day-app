import { restartPage } from './hand-tests/page-program';
import type { Harness } from './harness.domain';
import { isExpectedError } from './harness.error';
import { checkStreams } from './stream-check';

export async function checkStreamsForLog(harness: Harness): Promise<string> {
  const lines = await listCheckLines(harness);
  const time = new Date().toISOString();
  return lines.map(line => `${time} ${line}\n`).join('');
}

async function listCheckLines(harness: Harness): Promise<string[]> {
  try {
    const pageLines = await restartPage(harness);
    const lines = await checkStreams(harness);
    return [...pageLines, ...lines];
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
