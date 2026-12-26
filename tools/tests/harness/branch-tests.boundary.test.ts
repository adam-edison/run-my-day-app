import { rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { runBranchTests } from '../../harness/branch-tests';
import {
  answerTests,
  createBranchWithTests,
  makeRun,
} from '../_fixtures/harness/branch-with-tests';
import { answerGitHub } from '../_fixtures/harness/harness';
import { listLoggedChecks } from '../_fixtures/harness/logged-checks';

describe('running the tests of a branch', () => {
  it('runs each test file that the branch added or changed, committed or not', async () => {
    const { harness, folder } = await createBranchWithTests({
      'packages/core/tests/scan.unit.test.ts': 'unit',
      'apps/client/tests/Scan.component.test.tsx': 'component',
      'packages/core/src/scan.ts': 'code',
    });
    await writeFile(join(folder, 'packages/core/tests/old.unit.test.ts'), 'changed');
    await writeFile(join(folder, 'e2e/new.e2e.test.ts'), 'new');

    const exitCode = await runBranchTests(harness, { folder, testArgs: [] });

    expect(exitCode).toBe(0);
    expect(await listLoggedChecks(harness)).toEqual([
      'run test:unit -- packages/core/tests/old.unit.test.ts packages/core/tests/scan.unit.test.ts',
      'run test:component -- tests/Scan.component.test.tsx',
      'run test:e2e -- e2e/new.e2e.test.ts',
    ]);
  });

  it('runs only the named files, by their path from the current folder', async () => {
    const { harness, folder } = await createBranchWithTests({
      'packages/core/tests/a.unit.test.ts': 'a',
      'packages/core/tests/b.unit.test.ts': 'b',
    });

    const testArgs = ['tests/b.unit.test.ts'];
    await runBranchTests(harness, { folder: join(folder, 'packages/core'), testArgs });

    expect(await listLoggedChecks(harness)).toEqual([
      'run test:unit -- packages/core/tests/b.unit.test.ts',
    ]);
  });

  it('refuses a test file that the branch did not touch, and runs nothing', async () => {
    const { harness, folder } = await createBranchWithTests({ 'e2e/scan.e2e.test.ts': 'scan' });
    const testArgs = ['e2e/scan.e2e.test.ts', 'e2e/untouched.e2e.test.ts'];

    const running = runBranchTests(harness, { folder, testArgs });

    await expect(running).rejects.toThrow(
      'This branch did not add or change these test files, and they did not fail. ' +
        'GitHub runs every other test, so nothing was run:\ne2e/untouched.e2e.test.ts'
    );
    expect(await listLoggedChecks(harness)).toEqual([]);
  });

  it('refuses an option of a test runner', async () => {
    const { harness, folder } = await createBranchWithTests({ 'e2e/scan.e2e.test.ts': 'scan' });

    const running = runBranchTests(harness, { folder, testArgs: ['--repeat-each=20'] });

    await expect(running).rejects.toThrow('--repeat-each=20 is not an option');
  });

  it('runs a failed file again with --failed, until it passes', async () => {
    const { harness, folder } = await createBranchWithTests({
      'packages/core/tests/a.unit.test.ts': 'a',
      'packages/core/tests/b.unit.test.ts': 'b',
    });
    const failing = await answerTests(
      harness,
      'echo " FAIL   unit  packages/core/tests/a.unit.test.ts > adds"; exit 1'
    );

    const firstExitCode = await runBranchTests(failing, { folder, testArgs: [] });
    await rm(join(dirname(harness.repositoryFolder), 'checks.log'));
    const secondExitCode = await runBranchTests(harness, { folder, testArgs: ['--failed'] });
    const thirdExitCode = await runBranchTests(harness, { folder, testArgs: ['--failed'] });

    expect([firstExitCode, secondExitCode, thirdExitCode]).toEqual([1, 0, 0]);
    expect(await listLoggedChecks(harness)).toEqual([
      'run test:unit -- packages/core/tests/a.unit.test.ts',
    ]);
  });

  it('runs an untouched file that failed in the newest finished run on GitHub', async () => {
    const { harness, folder } = await createBranchWithTests({});
    const failure = '  1) [chromium] \u203a e2e/untouched.e2e.test.ts:3:1 \u203a opens';
    const steps = [{ number: 2, name: 'Run the tests', conclusion: 'failure' }];
    const running = { ...makeRun(92, null), status: 'in_progress' };
    answerGitHub(harness, {
      'actions/runs': { total_count: 2, workflow_runs: [running, makeRun(91, 'failure')] },
      'actions/runs/91/jobs': { total_count: 1, jobs: [{ id: 5, name: 'Check', steps }] },
      'actions/jobs/5/steps/2/logs': `2026-12-19T03:35:50.4995434Z ${failure}\n`,
    });

    await runBranchTests(harness, { folder, testArgs: ['e2e/untouched.e2e.test.ts'] });

    expect(await listLoggedChecks(harness)).toEqual(['run test:e2e -- e2e/untouched.e2e.test.ts']);
  });

  it('leaves out an older failure on GitHub when the newest run passed', async () => {
    const { harness, folder } = await createBranchWithTests({});
    const runs = [makeRun(92, 'success'), makeRun(91, 'failure')];
    answerGitHub(harness, { 'actions/runs': { total_count: 2, workflow_runs: runs } });

    const exitCode = await runBranchTests(harness, { folder, testArgs: ['--failed'] });

    expect(exitCode).toBe(0);
    expect(await listLoggedChecks(harness)).toEqual([]);
  });
});
