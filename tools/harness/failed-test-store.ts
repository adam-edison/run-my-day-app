import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';

import { findFailedTestFiles, updateFailedTests } from './failed-tests.domain';

const FAILED_TESTS_FILE = 'working-files/failed-tests.json';

export async function readFailedTests(folder: string): Promise<string[]> {
  try {
    const text = await readFile(join(folder, FAILED_TESTS_FILE), 'utf8');
    return JSON.parse(text) as string[];
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === 'ENOENT') {
      return [];
    }

    throw error;
  }
}

export async function saveTestResult(
  folder: string,
  { ran, output, exitCode }: { ran: string[]; output: string; exitCode: number }
): Promise<void> {
  const failed = exitCode === 0 ? [] : findFailedTestFiles(output);
  const before = await readFailedTests(folder);
  const path = join(folder, FAILED_TESTS_FILE);
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, JSON.stringify(updateFailedTests(before, { ran, failed })));
}
