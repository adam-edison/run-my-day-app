import { stripVTControlCharacters } from 'node:util';

import { isTestFile, toRepositoryPath } from './test-kinds.domain';

const VITEST_OR_JEST_FAILURE = /^\s*FAIL\s+(?:.*?\s)?(\S+\.test\.tsx?)(?=\s|$)/;
const PLAYWRIGHT_FAILURE = /^\s*\d+\) (?:\[[^\]]+\] › )?(\S+\.test\.ts):\d+/;

export function findFailedTestFiles(output: string): string[] {
  const lines = stripVTControlCharacters(output).split('\n');
  const files = lines.flatMap(line => {
    const file = VITEST_OR_JEST_FAILURE.exec(line)?.[1] ?? PLAYWRIGHT_FAILURE.exec(line)?.[1];
    return file !== undefined && isTestFile(file) ? [toRepositoryPath(file)] : [];
  });
  return [...new Set(files)];
}

export function updateFailedTests(
  before: string[],
  { ran, failed }: { ran: string[]; failed: string[] }
): string[] {
  const stillFailed = before.filter(file => !ran.includes(file));
  return [...new Set([...stillFailed, ...failed])].sort();
}
