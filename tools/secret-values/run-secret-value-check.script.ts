import { resolve } from 'node:path';

import { findCommitProblems } from './secret-value-check';

const BLOCKED_EXIT_CODE = 1;
const GIT_TIMEOUT_MILLISECONDS = 30_000;
const DOPPLER_TIMEOUT_MILLISECONDS = 30_000;
const VARLOCK_TIMEOUT_MILLISECONDS = 30_000;
const VARLOCK_PATH = resolve(import.meta.dirname, '../../node_modules/.bin/varlock');

async function main(): Promise<void> {
  const problems = await findCommitProblems({
    repositoryFolder: process.cwd(),
    git: { path: 'git', timeoutMilliseconds: GIT_TIMEOUT_MILLISECONDS },
    doppler: { path: 'doppler', timeoutMilliseconds: DOPPLER_TIMEOUT_MILLISECONDS },
    varlock: { path: VARLOCK_PATH, timeoutMilliseconds: VARLOCK_TIMEOUT_MILLISECONDS },
  });

  if (problems.length > 0) {
    process.stderr.write(`${problems.join('\n')}\n`);
    process.exitCode = BLOCKED_EXIT_CODE;
  }
}

await main();
