import { appendFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';

import type { Harness } from '../../../harness/harness.domain';
import type { SentRequest } from '../github/fake-github';

export const PROGRAM_CALLS_FILE = 'program-calls.log';

export function noteGitHubRequest(callsPath: string, { method, path, body }: SentRequest): void {
  const bodyText = body === undefined ? '' : ` ${JSON.stringify(body)}`;
  appendFileSync(callsPath, `github ${method} ${path}${bodyText}\n`);
}

export async function listGitHubCalls(harness: Harness): Promise<string[]> {
  const calls = await listProgramCalls(harness);
  return calls.filter(call => call.startsWith('github '));
}

export async function listProgramCalls(harness: Harness): Promise<string[]> {
  const callsPath = join(dirname(harness.sessionRecordsFolder), PROGRAM_CALLS_FILE);
  const text = await readFile(callsPath, 'utf8').catch(() => '');
  return text.split('\n').filter(line => line !== '');
}
