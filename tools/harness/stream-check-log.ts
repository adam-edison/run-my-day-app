import type { Harness } from './harness.domain';
import { HarnessError } from './harness.error';
import { checkStreams } from './stream-check';

export async function checkStreamsForLog(harness: Harness): Promise<string> {
  const lines = await listCheckLines(harness);
  const time = new Date().toISOString();
  return lines.map(line => `${time} ${line}\n`).join('');
}

async function listCheckLines(harness: Harness): Promise<string[]> {
  try {
    return await checkStreams(harness);
  } catch (error) {
    return [describeCheckFailure(error)];
  }
}

function describeCheckFailure(error: unknown): string {
  if (error instanceof HarnessError) {
    return `The check failed: ${error.message}`;
  }

  const details = error instanceof Error ? error.stack : String(error);
  return `The check failed unexpectedly: ${details}`;
}
