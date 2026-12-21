import { resolve } from 'node:path';

import type { Harness } from './harness';
import { HarnessError } from './harness.error';

const REPOSITORY_FOLDER = resolve(import.meta.dirname, '../..');
const DATABASE_PATH = resolve(REPOSITORY_FOLDER, '.harness/progress.sqlite');
const GH_TIMEOUT_MILLISECONDS = 30_000;
const FAILED_EXIT_CODE = 1;

export const HARNESS: Harness = {
  databasePath: DATABASE_PATH,
  gh: { path: 'gh', timeoutMilliseconds: GH_TIMEOUT_MILLISECONDS },
};

export async function printResult(run: () => Promise<string> | string): Promise<void> {
  try {
    const message = await run();
    process.stdout.write(`${message}\n`);
  } catch (error) {
    if (!(error instanceof HarnessError)) {
      throw error;
    }

    process.stderr.write(`${error.message}\n`);
    process.exitCode = FAILED_EXIT_CODE;
  }
}
