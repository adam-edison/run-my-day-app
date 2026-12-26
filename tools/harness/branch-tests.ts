import { existsSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

import type { GitHub } from '../github/github-client';
import { listWorkflowRuns, readFailedSteps, type WorkflowRun } from '../github/workflow-runs';
import { readFailedTests, saveTestResult } from './failed-test-store';
import { findFailedTestFiles } from './failed-tests.domain';
import { listGitLines, runGit } from './git-folder';
import type { Harness } from './harness.domain';
import { describeHarnessError, HarnessError } from './harness.error';
import { isTestFile, planTestRuns } from './test-kinds.domain';
import { runTestFiles } from './test-run';

const NEWEST_MAIN = 'origin/main';
const ONLY_FAILED = '--failed';
const NEWEST_RUNS = 20;
const FINISHED_RESULTS = ['success', 'failure', 'timed out'];

interface BranchTests {
  changed: string[];
  failed: string[];
}

export async function runBranchTests(
  harness: Harness,
  { folder: startFolder, testArgs }: { folder: string; testArgs: string[] }
): Promise<number> {
  const folder = await runGit(harness, startFolder, ['rev-parse', '--show-toplevel']);
  const files = await chooseTestFiles(harness, { folder, startFolder, testArgs });

  if (files.length === 0) {
    process.stdout.write('This branch has no test file to run.\n');
    return 0;
  }

  const exitCodes: number[] = [];

  for (const run of planTestRuns(files)) {
    const result = await runTestFiles(harness, folder, run);
    await saveTestResult(folder, { ran: run.files, ...result });
    exitCodes.push(result.exitCode);
  }

  return exitCodes.find(exitCode => exitCode !== 0) ?? 0;
}

async function chooseTestFiles(
  harness: Harness,
  { folder, startFolder, testArgs }: { folder: string; startFolder: string; testArgs: string[] }
): Promise<string[]> {
  const unknownOption = testArgs.find(arg => arg.startsWith('-') && arg !== ONLY_FAILED);

  if (unknownOption !== undefined) {
    throw new HarnessError(`${unknownOption} is not an option. Give test files, or ${ONLY_FAILED}`);
  }

  const { changed, failed } = await listBranchTests(harness, folder);

  if (testArgs.includes(ONLY_FAILED)) {
    return failed;
  }

  const allowed = [...new Set([...changed, ...failed])];

  if (testArgs.length === 0) {
    return allowed;
  }

  const named = testArgs.map(arg => relative(folder, resolve(startFolder, arg)));
  const refused = named.filter(file => !allowed.includes(file));

  if (refused.length > 0) {
    const rule = 'This branch did not add or change these test files, and they did not fail';
    const reason = 'GitHub runs every other test, so nothing was run';
    throw new HarnessError([`${rule}. ${reason}:`, ...refused].join('\n'));
  }

  return named;
}

async function listBranchTests(harness: Harness, folder: string): Promise<BranchTests> {
  const diffArgs = ['diff', '--name-only', '--diff-filter=d', '--merge-base', NEWEST_MAIN];
  const newArgs = ['ls-files', '--others', '--exclude-standard'];
  const changed = [
    ...(await listGitLines(harness, folder, diffArgs)),
    ...(await listGitLines(harness, folder, newArgs)),
  ];
  const branch = await runGit(harness, folder, ['branch', '--show-current']);
  const failed = [
    ...(await readFailedTests(folder)),
    ...(await listFailedOnGitHub(harness.github, branch)),
  ];
  return {
    changed: changed.filter(isTestFile),
    failed: [...new Set(failed)].filter(file => existsSync(join(folder, file))),
  };
}

async function listFailedOnGitHub(github: GitHub, branch: string): Promise<string[]> {
  try {
    const options = { branch, workflow: undefined, limit: NEWEST_RUNS };
    const runs = await listWorkflowRuns(github, options);
    const failedRuns = listNewestResults(runs).filter(run => run.result !== 'success');
    const steps = await Promise.all(failedRuns.map(run => readFailedSteps(github, run.id)));
    const lines = steps.flat().flatMap(step => step.lines);
    return findFailedTestFiles(lines.join('\n'));
  } catch (error) {
    const reason = describeHarnessError(error);
    process.stderr.write(`The tests that failed on GitHub are not known. ${reason}\n`);
    return [];
  }
}

function listNewestResults(runs: WorkflowRun[]): WorkflowRun[] {
  const finished = runs.filter(run => !run.isFromFork && FINISHED_RESULTS.includes(run.result));
  return finished.filter(
    (run, index) => finished.findIndex(({ name }) => name === run.name) === index
  );
}
