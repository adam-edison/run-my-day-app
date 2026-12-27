import { describe, expect, it } from 'vitest';

import { updateHandTest } from '../../harness/hand-tests/app-updates';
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
import { commitFile } from '../_fixtures/harness/ticket-repository';
import { runGit } from '../_fixtures/secret-scan-folders';

const SESSION = '#38 Scan folders';
const WOKEN = ['Stream 1: woken with a hand test message'];

describe('a submitted hand test when main moves', { timeout: 15_000 }, () => {
  it('asks the idle stream once for each commit of main to solve a conflict', async () => {
    const { harness, folder } = await startWithTicketBranch();
    await commitFile(folder, 'scan.ts', 'branch');
    runGit(folder, ['push', '--quiet']);
    await publishText(harness, TWO_CASES, { needsApp: false });
    const address = await openPage(harness);
    await markCase(address, requireHandTest(harness), { number: 1, result: 'passed' });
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
    await submitTest(address, requireHandTest(harness));
    await checkStreams(harness);
    await changeFakeSession(harness, SESSION, { state: 'done' });
    await commitFile(harness.repositoryFolder, 'newest.txt', 'from main');

    await updateHandTest(harness, 38);

    expect(await checkStreams(harness)).toEqual([]);
  });
});
