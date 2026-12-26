import { join } from 'node:path';

import { describeMerge, listPullRequests } from '../github/pull-requests';
import { readTicketNumber } from '../github/ticket-branch.domain';
import { planTestRuns } from './changed-tests.domain';
import { listGitLines, listUncommittedFiles, runGit } from './git-folder';
import type { Harness } from './harness.domain';
import { describeHarnessError, HarnessError } from './harness.error';
import { hasPassed } from './logged-run';
import { runOutsideProgram } from './outside-program';

const NEWEST_MAIN = 'origin/main';
const TEST_SCRIPT = join(import.meta.dirname, 'run-harness-test.script.ts');
const STATIC_CHECKS = [
  'format:check',
  'lint:check',
  'typecheck',
  'unused:check',
  'duplicates:check',
];

interface Branch {
  name: string;
  folder: string;
  logFolder: string;
  environment?: NodeJS.ProcessEnv | undefined;
}

interface Check {
  name: string;
  path: string;
  programArgs: string[];
}

export async function prepareHandTest(
  harness: Harness,
  folder: string,
  environment?: NodeJS.ProcessEnv
): Promise<string> {
  const branch = { ...(await readBranch(harness, folder)), environment };
  await requireNoUncommittedFiles(harness, branch);
  await mergeMain(harness, branch);
  await runOutsideProgram(harness.npm, ['install'], branch.folder);
  const staticChecks = STATIC_CHECKS.map(name => ({
    name,
    path: harness.npm.path,
    programArgs: ['run', name],
  }));
  const testChecks = await listTestChecks(harness, branch);
  await runChecks(branch, staticChecks);
  await runChecks(branch, testChecks);
  await requireNoUncommittedFiles(harness, branch);
  const pushArgs = ['push', '--quiet', '--set-upstream', 'origin', branch.name];
  await runGit(harness, branch.folder, pushArgs);
  const commit = await runGit(harness, branch.folder, ['rev-parse', '--short', 'HEAD']);
  const passed = [...staticChecks, ...testChecks].map(check => check.name).join(', ');
  return [
    `Pushed ${branch.name} at ${commit}, with the newest main.`,
    `Passed: ${passed}`,
    await describePullRequest(harness, branch),
  ].join('\n');
}

async function readBranch(harness: Harness, startFolder: string): Promise<Branch> {
  const folder = await runGit(harness, startFolder, ['rev-parse', '--show-toplevel']);
  const name = await runGit(harness, folder, ['branch', '--show-current']);
  const ticketNumber = readTicketNumber(name);

  if (ticketNumber === undefined) {
    throw new HarnessError(`${folder} is not on the branch of a ticket`);
  }

  return { name, folder, logFolder: join(folder, 'working-files', String(ticketNumber)) };
}

async function requireNoUncommittedFiles(harness: Harness, { folder }: Branch): Promise<void> {
  const files = await listUncommittedFiles(harness, folder);

  if (files.length > 0) {
    const problem = 'Commit these files, and run this script again. Nothing was pushed';
    throw new HarnessError([`${problem}:`, ...files].join('\n'));
  }
}

async function mergeMain(harness: Harness, { folder }: Branch): Promise<void> {
  await runGit(harness, folder, ['fetch', '--quiet', 'origin']);

  try {
    await runGit(harness, folder, ['merge', '--quiet', '--no-edit', NEWEST_MAIN]);
  } catch (error) {
    const reason = describeHarnessError(error);
    const conflictArgs = ['diff', '--name-only', '--diff-filter=U'];
    const files = await listGitLines(harness, folder, conflictArgs);

    if (files.length === 0) {
      throw new HarnessError(`main was not merged. ${reason}`);
    }

    const problem = 'The newest main conflicts with this branch, and the merge is still open';
    const nextStep = 'Resolve these files, commit, and run this script again';
    throw new HarnessError([`${problem}. ${nextStep}:`, ...files].join('\n'));
  }
}

async function listTestChecks(harness: Harness, { folder }: Branch): Promise<Check[]> {
  const diffArgs = ['diff', '--name-only', '--diff-filter=d', `${NEWEST_MAIN}...HEAD`];
  const runs = planTestRuns(await listGitLines(harness, folder, diffArgs));
  return runs.map(({ script, files, isRunByHarness }) =>
    isRunByHarness
      ? {
          name: script,
          path: harness.check.path,
          programArgs: [TEST_SCRIPT, script, ...files],
        }
      : { name: script, path: harness.npm.path, programArgs: ['run', script, '--', ...files] }
  );
}

async function runChecks(
  { folder, logFolder, environment }: Branch,
  checks: Check[]
): Promise<void> {
  const failures: string[] = [];

  for (const { name, path, programArgs } of checks) {
    const logPath = join(logFolder, `${name.replace(':', '-')}.log`);
    const isPassed = await hasPassed({ path, programArgs, folder, logPath, environment });

    if (!isPassed) {
      failures.push(`${name}: ${logPath}`);
    }
  }

  if (failures.length > 0) {
    const problem = 'These checks did not pass, so nothing was pushed';
    throw new HarnessError([`${problem}. Each file has the full output:`, ...failures].join('\n'));
  }
}

async function describePullRequest({ github }: Harness, { name }: Branch): Promise<string> {
  const [pull] = await listPullRequests(github, { state: 'open', branch: name });
  return pull === undefined
    ? 'The branch has no open pull request.'
    : describeMerge(github, pull.number);
}
