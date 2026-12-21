import { join } from 'node:path';

import type { Harness } from '../../../harness/harness.domain';
import { createEmptyFolder } from '../secret-scan-folders';
import { createFakeProgram } from '../secret-values/secret-value-check';

const GH_TIMEOUT_MILLISECONDS = 4000;

export async function createDatabasePath(): Promise<string> {
  const folder = await createEmptyFolder();
  return join(folder, '.harness', 'progress.sqlite');
}

export async function createHarness(ghScript: string): Promise<Harness> {
  const databasePath = await createDatabasePath();
  const ghPath = await createFakeProgram('gh', ghScript);
  return { databasePath, gh: { path: ghPath, timeoutMilliseconds: GH_TIMEOUT_MILLISECONDS } };
}

export function printJson(output: unknown): string {
  const json = JSON.stringify(output);
  return `printf '%s' '${json}'`;
}
