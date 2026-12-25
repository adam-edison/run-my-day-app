import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { forgetOpenApps, updateHandTest } from '../../harness/hand-tests/app-updates';
import { checkStreams } from '../../harness/stream-check';
import { changeComputers, listContainerCalls } from '../_fixtures/harness/containers';
import { readLastMessage } from '../_fixtures/harness/github';
import {
  markCase,
  openPage,
  publishText,
  readApp,
  requireHandTest,
  startWithTicketBranch,
  TWO_CASES,
} from '../_fixtures/harness/hand-tests';
import { changeFakeSession } from '../_fixtures/harness/harness';
import { listLoggedChecks, runWithLoggedChecks } from '../_fixtures/harness/logged-checks';
import { commitFile } from '../_fixtures/harness/ticket-repository';
import { runGit } from '../_fixtures/secret-scan-folders';

const TIMEOUT_MILLISECONDS = 15_000;

describe('the app of a hand test', { timeout: TIMEOUT_MILLISECONDS }, () => {
  it('opens for a waiting test, stays open, and opens again after a restart', async () => {
    const { harness } = await startWithTicketBranch();
    await publishText(harness, TWO_CASES);
    const stateBefore = readApp(harness).state;

    await updateHandTest(harness, 38);
    const appAfterOpening = readApp(harness);
    await updateHandTest(harness, 38);
    const firstCalls = await listContainerCalls(harness);
    forgetOpenApps(harness);
    await changeComputers(harness, { 'macBookPro/app-fails': '' });
    await updateHandTest(harness, 38);

    const allCalls = await listContainerCalls(harness);
    const appStart = / docker start .*-app/;
    expect(stateBefore).toBe('starting');
    expect(appAfterOpening).toMatchObject({ state: 'ready', address: 'http://localhost:3200' });
    expect(firstCalls.filter(call => appStart.test(call))).toHaveLength(1);
    expect(allCalls.filter(call => appStart.test(call))).toHaveLength(2);
    expect(readApp(harness).state).toBe('ready');
  });

  it('does not open for a test that needs no app', async () => {
    const { harness } = await startWithTicketBranch();
    await publishText(harness, TWO_CASES, { needsApp: false });

    await updateHandTest(harness, 38);

    const calls = await listContainerCalls(harness);
    expect(calls.filter(call => call.includes('docker create'))).toEqual([]);
    expect(readApp(harness).state).toBe('ready');
  });

  it('tells the page and the stream once when it does not start', async () => {
    const { harness } = await startWithTicketBranch();
    await publishText(harness, TWO_CASES);
    await changeComputers(harness, { 'app-does-not-answer': '', 'macBookPro/app-fails': '' });

    await updateHandTest(harness, 38);
    await updateHandTest(harness, 38);

    const lines = await checkStreams(harness);
    const message = await readLastMessage(harness);
    expect(readApp(harness).state).toBe('failed');
    expect(lines).toContain('Stream 1: woken with a hand test message');
    expect(message?.match(/The app copy did not start/g)).toHaveLength(1);
    expect(message).toContain('The web build failed');
  });
});

describe('a waiting hand test when main moves', { timeout: TIMEOUT_MILLISECONDS }, () => {
  it('merges main, checks it, and opens the app again with its data', async () => {
    const started = await startWithTicketBranch();
    const harness = await runWithLoggedChecks(started.harness);
    await publishText(harness, TWO_CASES);
    await updateHandTest(harness, 38);
    const firstCommit = readApp(harness).commit;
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

  it('gives a conflict to the stream once for each commit of main', async () => {
    const { harness, folder } = await startWithTicketBranch();
    await commitFile(folder, 'scan.ts', 'branch');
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
});
