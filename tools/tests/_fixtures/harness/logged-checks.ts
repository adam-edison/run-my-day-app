import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';

import type { Harness } from '../../../harness/harness.domain';
import { createFakeProgram } from '../secret-values/secret-value-check';

const CHECKS_FILE = 'checks.log';

export async function runWithLoggedChecks(
  harness: Harness,
  failingCheck = 'none'
): Promise<Harness> {
  const logPath = join(dirname(harness.repositoryFolder), CHECKS_FILE);
  const script = [
    `echo "$@" | sed 's#/.*/run-harness-test.script.ts#harness#' >> '${logPath}'`,
    `case "$*" in *${failingCheck}*) echo "The full output of ${failingCheck}"; exit 1;; esac`,
  ].join('\n');
  const programPath = await createFakeProgram('npm', script);
  return {
    ...harness,
    npm: { ...harness.npm, path: programPath },
    check: { ...harness.check, path: programPath },
  };
}

export async function listLoggedChecks(harness: Harness): Promise<string[]> {
  const logPath = join(dirname(harness.repositoryFolder), CHECKS_FILE);
  const text = await readFile(logPath, 'utf8').catch(() => '');
  return text.split('\n').filter(line => line !== '');
}
