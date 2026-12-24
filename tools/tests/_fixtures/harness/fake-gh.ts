import { writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';

import type { Harness } from '../../../harness/harness.domain';
import { PROGRAM_CALLS_FILE } from './program-calls';

export const BUILD_ORDER_FILE = 'build-order.json';
const FAILING_STATUS_FILE = 'failing/status-change';
const FAKE_GITHUB_PATH = resolve(import.meta.dirname, 'run-fake-github.script.ts');

export function writeFakeGhScript(stateFolder: string, lastAnswer: string): string {
  const buildOrderPath = join(stateFolder, BUILD_ORDER_FILE);
  const failingStatusPath = join(stateFolder, FAILING_STATUS_FILE);
  return [
    `printf 'gh %s\\n' "$*" >> '${join(stateFolder, PROGRAM_CALLS_FILE)}'`,
    `case "$2" in repos/*) exec '${process.execPath}' '${FAKE_GITHUB_PATH}' '${stateFolder}' "$@";; esac`,
    `case "$*" in *'--method PATCH'*)`,
    `  if [ -f '${failingStatusPath}' ]; then echo 'HTTP 502: Bad Gateway' >&2; exit 1; fi`,
    `  printf '{}'; exit 0;;`,
    `esac`,
    `if [ -f '${buildOrderPath}' ]; then cat '${buildOrderPath}'; exit 0; fi`,
    lastAnswer,
  ].join('\n');
}

export async function failStatusChanges(harness: Harness): Promise<void> {
  const stateFolder = dirname(harness.sessionRecordsFolder);
  await writeFile(join(stateFolder, FAILING_STATUS_FILE), '');
}
