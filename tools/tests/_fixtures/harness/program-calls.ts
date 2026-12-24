import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';

import type { Harness } from '../../../harness/harness.domain';

export const PROGRAM_CALLS_FILE = 'program-calls.log';

export async function listGhCalls(harness: Harness): Promise<string[]> {
  const calls = await listProgramCalls(harness);
  return calls.filter(call => call.startsWith('gh '));
}

export async function listProgramCalls(harness: Harness): Promise<string[]> {
  const callsPath = join(dirname(harness.sessionRecordsFolder), PROGRAM_CALLS_FILE);
  const text = await readFile(callsPath, 'utf8').catch(() => '');
  return text.split('\n').filter(line => line !== '');
}
