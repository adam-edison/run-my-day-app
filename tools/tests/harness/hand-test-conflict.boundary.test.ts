import { describe, expect, it } from 'vitest';

import { updateHandTest } from '../../harness/hand-tests/app-updates';
import { prepareHandTest } from '../../harness/prepare-hand-test';
import { checkStreams } from '../../harness/stream-check';
import { readLastMessage } from '../_fixtures/harness/github';
import {
  markCase,
  openPage,
  publishText,
  requireHandTest,
  startWithTicketBranch,
  submitTest,
  TWO_CASES,
} from '../_fixtures/harness/hand-tests';
import { changeFakeSession } from '../_fixtures/harness/harness';
import { runWithLoggedChecks } from '../_fixtures/harness/logged-checks';
import { commitFile } from '../_fixtures/harness/ticket-repository';
import { runGit } from '../_fixtures/secret-scan-folders';

const SESSION = '#38 Scan folders';
const WOKEN = ['Stream 1: woken with a harness message'];

describe('a hand test that the developer passed, when main moves', { timeout: 15_000 }, () => {
  it('asks the idle stream once for each commit of main to solve a conflict', async () => {
    const { harness, folder } = await startWithTicketBranch();
    await commitFile(folder, 'scan.ts', 'branch');
    runGit(folder, ['push', '--quiet']);
    await publishText(harness, TWO_CASES, { needsApp: false });
    const address = await openPage(harness);
    await markCase(address, requireHandTest(harness), { number: 1, result: 'passed' });
    await markCase(address, requireHandTest(harness), { number: 2, result: 'passed' });
    await submitTest(address, requireHandTest(harness));
    await checkStreams(harness);
    await commitFile(harness.repositoryFolder, 'scan.ts', 'main');

    await changeFakeSession(harness, SESSION, { state: 'working' });
    await updateHandTest(harness, 38);
    await changeFakeSession(harness, SESSION, { state: 'done' });
    const linesWhileBusy = await checkStreams(harness);
    await updateHandTest(harness, 38);
    const linesAfterConflict = await checkStreams(harness);
    const message = await readLastMessage(harness);
    await changeFakeSession(harness, SESSION, { state: 'done' });
    await updateHandTest(harness, 38);
    const linesAfterRepeat = await checkStreams(harness);
    await commitFile(harness.repositoryFolder, 'scan.ts', 'main again');
    await updateHandTest(harness, 38);
    const linesAfterNextCommit = await checkStreams(harness);

    expect(linesWhileBusy).toEqual([]);
    expect(linesAfterConflict).toEqual(WOKEN);
    expect(message).toContain('The newest main conflicts with the branch of #38');
    expect(linesAfterRepeat).toEqual([]);
    expect(linesAfterNextCommit).toEqual(WOKEN);
  });

  it('leaves the stream alone when main has no conflict with its branch', async () => {
    const { harness } = await startWithTicketBranch();
    await publishText(harness, TWO_CASES, { needsApp: false });
    const address = await openPage(harness);
    await markCase(address, requireHandTest(harness), { number: 1, result: 'passed' });
    await markCase(address, requireHandTest(harness), { number: 2, result: 'passed' });
    await submitTest(address, requireHandTest(harness));
    await checkStreams(harness);
    await changeFakeSession(harness, SESSION, { state: 'done' });
    await commitFile(harness.repositoryFolder, 'newest.txt', 'from main');

    await updateHandTest(harness, 38);

    expect(await checkStreams(harness)).toEqual([]);
  });
});

describe('a hand test with a failed test case, when main conflicts with its branch', () => {
  it('leaves the stream alone until the stream merges main itself', async () => {
    const started = await startWithTicketBranch();
    const { folder } = started;
    const harness = await runWithLoggedChecks(started.harness);
    await commitFile(folder, 'scan.ts', 'branch');
    runGit(folder, ['push', '--quiet']);
    await publishText(harness, TWO_CASES, { needsApp: false });
    const address = await openPage(harness);
    await markCase(address, requireHandTest(harness), { number: 1, result: 'failed' });
    await submitTest(address, requireHandTest(harness));
    await checkStreams(harness);
    await changeFakeSession(harness, SESSION, { state: 'done' });
    await commitFile(harness.repositoryFolder, 'scan.ts', 'main');
    await updateHandTest(harness, 38);
    const linesBeforeMerge = await checkStreams(harness);

    runGit(folder, ['fetch', '--quiet', 'origin']);
    runGit(folder, ['merge', '--quiet', '--strategy', 'ours', '--no-edit', 'origin/main']);
    await prepareHandTest(harness, folder, { mergesMain: true });
    await commitFile(harness.repositoryFolder, 'scan.ts', 'main again');
    await updateHandTest(harness, 38);

    expect(linesBeforeMerge).toEqual([]);
    expect(await checkStreams(harness)).toEqual(WOKEN);
    expect(await readLastMessage(harness)).toContain('The newest main conflicts with the branch');
  });
});
