import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import {
  forgetOpenApps,
  listTestedTickets,
  updateHandTest,
} from '../../harness/hand-tests/app-updates';
import { checkStreams } from '../../harness/stream-check';
import { makeIssue } from '../_fixtures/github/answers';
import { listContainerCalls } from '../_fixtures/harness/containers';
import { readLastMessage } from '../_fixtures/harness/github';
import {
  markCase,
  openPage,
  publishText,
  readApp,
  readPageList,
  requireHandTest,
  startWithTicketBranch,
  submitTest,
  TWO_CASES,
} from '../_fixtures/harness/hand-tests';
import { answerGitHub, changeFakeSession } from '../_fixtures/harness/harness';
import { listLoggedChecks, runWithLoggedChecks } from '../_fixtures/harness/logged-checks';
import { commitFile } from '../_fixtures/harness/ticket-repository';
import { runGit } from '../_fixtures/secret-scan-folders';
import { createFakeProgram } from '../_fixtures/secret-values/secret-value-check';

const TIMEOUT_MILLISECONDS = 15_000;

describe('a waiting hand test when main moves', { timeout: TIMEOUT_MILLISECONDS }, () => {
  it('keeps the branch and its open app as they are when main has no conflict with it', async () => {
    const started = await startWithTicketBranch();
    const harness = await runWithLoggedChecks(started.harness);
    await publishText(harness, TWO_CASES);
    await updateHandTest(harness, 38);
    const openApp = readApp(harness);
    await commitFile(harness.repositoryFolder, 'newest.txt', 'from main');

    await updateHandTest(harness, 38);

    expect(runGit(started.folder, ['rev-list', '--count', 'HEAD..origin/main']).trim()).toBe('1');
    expect(openApp.state).toBe('ready');
    expect(readApp(harness)).toEqual(openApp);
    expect(await listLoggedChecks(harness)).toEqual([]);
  });

  it('merges main, checks a branch with a new commit, and opens the app again with its data', async () => {
    const started = await startWithTicketBranch();
    const harness = await runWithLoggedChecks(started.harness);
    await publishText(harness, TWO_CASES);
    await updateHandTest(harness, 38);
    const firstCommit = readApp(harness).commit;
    await commitFile(started.folder, 'fix.txt', 'from the branch');
    await commitFile(harness.repositoryFolder, 'newest.txt', 'from main');

    await updateHandTest(harness, 38);

    const calls = await listContainerCalls(harness);
    const app = readApp(harness);
    expect(runGit(started.folder, ['log', '--format=%s', 'HEAD..origin/main'])).toBe('');
    expect(await listLoggedChecks(harness)).toContain('run lint:check');
    expect(app.state).toBe('ready');
    expect(app.commit).not.toBe(firstCommit);
    expect(calls.filter(call => call.includes('volume rm'))).toEqual([]);
  });

  it('leaves the branch alone while the stream works', async () => {
    const { harness, folder } = await startWithTicketBranch();
    await publishText(harness, TWO_CASES, { needsApp: false });
    await commitFile(harness.repositoryFolder, 'newest.txt', 'from main');
    await changeFakeSession(harness, '#38 Scan folders', { state: 'working' });

    await updateHandTest(harness, 38);

    runGit(folder, ['fetch', '--quiet', 'origin']);
    expect(runGit(folder, ['rev-list', '--count', 'HEAD..origin/main']).trim()).toBe('1');
  });

  it('leaves the branch alone after the developer started the test', async () => {
    const { harness, folder } = await startWithTicketBranch();
    await publishText(harness, TWO_CASES, { needsApp: false });
    const address = await openPage(harness);
    await markCase(address, requireHandTest(harness), { number: 1, result: 'passed' });
    await commitFile(harness.repositoryFolder, 'newest.txt', 'from main');

    await updateHandTest(harness, 38);

    runGit(folder, ['fetch', '--quiet', 'origin']);
    expect(runGit(folder, ['rev-list', '--count', 'HEAD..origin/main']).trim()).toBe('1');
  });

  it('is no longer waiting after its ticket is finished', async () => {
    const { harness } = await startWithTicketBranch();
    await publishText(harness, TWO_CASES, { needsApp: false });
    const waitingBefore = listTestedTickets(harness);
    answerGitHub(harness, { 'issues/38': makeIssue(38, { state: 'closed' }) });

    await checkStreams(harness);

    const address = await openPage(harness);
    expect(waitingBefore).toEqual([38]);
    expect(listTestedTickets(harness)).toEqual([]);
    expect(await readPageList(address)).toEqual({ pullRequests: [], questions: [], tests: [] });
  });

  it('gives a conflict to the stream once for each commit of main', async () => {
    const { harness, folder } = await startWithTicketBranch();
    await commitFile(folder, 'scan.ts', 'branch');
    runGit(folder, ['push', '--quiet']);
    await publishText(harness, TWO_CASES, { needsApp: false });
    await commitFile(harness.repositoryFolder, 'scan.ts', 'main');

    await updateHandTest(harness, 38);
    const state = readApp(harness).state;
    await updateHandTest(harness, 38);
    await checkStreams(harness);
    const message = await readLastMessage(harness);
    await writeFile(join(folder, 'scan.ts'), 'both');
    await commitFile(harness.repositoryFolder, 'other.ts', 'main');
    await changeFakeSession(harness, '#38 Scan folders', { state: 'done', startedAt: 0 });
    await updateHandTest(harness, 38);

    expect(state).toBe('fixing');
    expect(message?.match(/The newest main conflicts with this branch/g)).toHaveLength(1);
    expect(message).toContain('scan.ts');
    expect(await checkStreams(harness)).toEqual(['Stream 1: woken with a hand test message']);
  });

  it('stays with the stream after a failed check, until the hand test is on the page again', async () => {
    const started = await startWithTicketBranch();
    const failing = await runWithLoggedChecks(started.harness, 'lint:check');
    await publishText(failing, TWO_CASES);
    await commitFile(started.folder, 'fix.txt', 'from the branch');

    await updateHandTest(failing, 38);
    await updateHandTest(failing, 38);
    forgetOpenApps(failing);
    await updateHandTest(failing, 38);
    const app = readApp(failing);
    await checkStreams(failing);
    const message = await readLastMessage(failing);
    await changeFakeSession(failing, '#38 Scan folders', { state: 'done', startedAt: 0 });
    const passing = await runWithLoggedChecks(started.harness);
    await publishText(passing, TWO_CASES);
    await updateHandTest(passing, 38);

    expect(app).toMatchObject({ state: 'fixing', commit: null });
    expect(message?.match(/These checks did not pass/g)).toHaveLength(1);
    expect(readApp(passing).state).toBe('ready');
  });

  it('keeps the open app when the developer starts the test during the checks', async () => {
    const { harness, folder } = await startWithTicketBranch();
    await publishText(harness, TWO_CASES);
    await updateHandTest(harness, 38);
    const openCommit = readApp(harness).commit;
    const address = await openPage(harness);
    await commitFile(folder, 'fix.txt', 'from the branch');
    const goPath = `${harness.databasePath}-go`;
    const waitForGo = `while [ ! -f '${goPath}' ]; do sleep 0.05; done`;
    const path = await createFakeProgram('npm', waitForGo);
    const slowHarness = {
      ...harness,
      npm: { ...harness.npm, path },
      check: { ...harness.check, path },
    };

    const update = updateHandTest(slowHarness, 38);
    await expect.poll(() => readApp(harness).state).toBe('updating');
    await markCase(address, requireHandTest(harness), { number: 1, result: 'passed' });
    await writeFile(goPath, '');
    await update;

    expect(readApp(harness)).toMatchObject({ state: 'ready', commit: openCommit });
  });

  it('still delivers results when the computer of the app is lost during the update', async () => {
    const started = await startWithTicketBranch();
    const harness = await runWithLoggedChecks(started.harness);
    await publishText(harness, TWO_CASES);
    const address = await openPage(harness);
    await commitFile(harness.repositoryFolder, 'newest.txt', 'from main');
    const shell = { ...harness.quickShell, path: 'false' };

    await updateHandTest({ ...harness, quickShell: shell }, 38);
    const state = readApp(harness).state;
    await markCase(address, requireHandTest(harness), { number: 1, result: 'passed' });
    await submitTest(address, requireHandTest(harness));
    await checkStreams(harness);

    const message = await readLastMessage(harness);
    expect(state).toBe('failed');
    expect(message).toContain('1. Scan a folder: passed');
    expect(message).toContain('its branch or its app needs a fix');
  });
});
