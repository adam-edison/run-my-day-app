import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { freeStreamByNumber } from '../../harness/harness';
import { checkStreams } from '../../harness/stream-check';
import { makeGitHubComment, readLastMessage } from '../_fixtures/harness/github';
import {
  findHandTest,
  markCase,
  openPage,
  publishText,
  requireHandTest,
  sendToPage,
  startWithTicketBranch,
  submitTest,
  TWO_CASES,
} from '../_fixtures/harness/hand-tests';
import {
  answerGitHub,
  changeFakeSession,
  endFailureForSession,
  failForSession,
  listClaudeCalls,
} from '../_fixtures/harness/harness';

const SESSION = '#38 Scan folders';
const PNG = Buffer.from('89504e470d0a1a0a00', 'hex');

describe('sending the results of a hand test', () => {
  it('gives the idle session each result, its notes, and the path of its screenshot', async () => {
    const { harness } = await startWithTicketBranch();
    await publishText(harness, TWO_CASES);
    const address = await openPage(harness);
    const handTest = requireHandTest(harness);
    await markCase(address, handTest, { number: 1, result: 'passed' });
    await markCase(address, handTest, { number: 2, result: 'failed', notes: 'One song\nstays' });
    const picturesPath = `/api/tests/38/cases/${handTest.cases[1]?.key}/screenshots`;
    const picture = { method: 'POST', body: PNG };
    const { answer } = await sendToPage(address, picturesPath, picture);
    await submitTest(address, handTest);

    const lines = await checkStreams(harness);
    const laterLines = await checkStreams(harness);

    const folder = join(dirname(harness.databasePath), 'hand-tests/38');
    expect(lines).toEqual(['Stream 1: woken with a hand test message']);
    expect(await readLastMessage(harness)).toContain(
      'The developer sent the results of the hand test for #38:\n\n' +
        '1. Scan a folder: passed\n' +
        '2. Empty a folder: failed\n   Notes: One song\n   stays\n' +
        `   Screenshot: ${folder}/${String(answer.fileName)}\n`
    );
    expect(existsSync(join(folder, String(answer.fileName)))).toBe(true);
    expect(laterLines).toEqual([]);
  });

  it('waits until a busy session has finished its work', async () => {
    const { harness } = await startWithTicketBranch();
    await publishText(harness, TWO_CASES);
    const address = await openPage(harness);
    const handTest = requireHandTest(harness);
    await markCase(address, handTest, { number: 1, result: 'passed' });
    await submitTest(address, handTest);
    await changeFakeSession(harness, SESSION, { state: 'working' });

    const busyLines = await checkStreams(harness);
    await changeFakeSession(harness, SESSION, { state: 'done' });
    const idleLines = await checkStreams(harness);

    expect(busyLines).toEqual([]);
    expect(idleLines).toEqual(['Stream 1: woken with a hand test message']);
  });

  it('keeps the results when the session does not stop, and sends them once later', async () => {
    const { harness } = await startWithTicketBranch();
    await publishText(harness, TWO_CASES);
    const address = await openPage(harness);
    const handTest = requireHandTest(harness);
    await markCase(address, handTest, { number: 1, result: 'passed' });
    await submitTest(address, handTest);
    await failForSession(harness, 'stop', SESSION);

    const failedLines = await checkStreams(harness);
    await endFailureForSession(harness, 'stop', SESSION);
    const retriedLines = await checkStreams(harness);
    const callsAfterRetry = await listClaudeCalls(harness, '--bg');
    await checkStreams(harness);

    expect(failedLines[0]).toMatch(/^Stream 1: its session did not stop/);
    expect(retriedLines).toEqual(['Stream 1: woken with a hand test message']);
    expect(await listClaudeCalls(harness, '--bg')).toEqual(callsAfterRetry);
  });

  it('sends new posts from GitHub and new results in one message', async () => {
    const { harness } = await startWithTicketBranch();
    await publishText(harness, TWO_CASES);
    const address = await openPage(harness);
    const handTest = requireHandTest(harness);
    await markCase(address, handTest, { number: 1, result: 'passed' });
    await submitTest(address, handTest);
    const post = makeGitHubComment('developer', 'https://github.com/o/r/issues/38#issuecomment-4');
    answerGitHub(harness, { 'issues/38/comments': [post] });

    const lines = await checkStreams(harness);

    const message = await readLastMessage(harness);
    expect(lines).toEqual(['Stream 1: woken with a hand test message and new posts from GitHub']);
    expect(message).toContain('1. Scan a folder: passed');
    expect(message).toContain('Please rename it.');
  });

  it('gives the results only to the stream that holds the ticket', async () => {
    const { harness } = await startWithTicketBranch({ 38: 'Scan folders', 267: 'Show tasks' });
    await publishText(harness, TWO_CASES);
    const address = await openPage(harness);
    const handTest = requireHandTest(harness);
    await markCase(address, handTest, { number: 1, result: 'passed' });
    await submitTest(address, handTest);

    const lines = await checkStreams(harness);

    expect(lines).toEqual(['Stream 1: woken with a hand test message']);
    expect(await listClaudeCalls(harness, 'stop')).toHaveLength(1);
  });

  it('sends a corrected result, and says which results it sent before', async () => {
    const { harness } = await startWithTicketBranch();
    await publishText(harness, TWO_CASES);
    const address = await openPage(harness);
    const handTest = requireHandTest(harness);
    await markCase(address, handTest, { number: 1, result: 'passed' });
    await markCase(address, handTest, { number: 2, result: 'passed' });
    await submitTest(address, handTest);

    await markCase(address, handTest, { number: 1, result: 'failed' });
    await submitTest(address, handTest);
    await checkStreams(harness);

    expect(await readLastMessage(harness)).toContain(
      '1. Scan a folder: failed\n2. Empty a folder: passed, as sent before\n'
    );
  });

  it('refuses to send when nothing is new', async () => {
    const { harness } = await startWithTicketBranch();
    await publishText(harness, TWO_CASES);
    const address = await openPage(harness);
    const handTest = requireHandTest(harness);

    const emptyStatus = await submitTest(address, handTest);
    await markCase(address, handTest, { number: 1, result: 'passed' });
    const firstStatus = await submitTest(address, handTest);
    const secondStatus = await submitTest(address, handTest);

    expect([emptyStatus, firstStatus, secondStatus]).toEqual([409, 200, 409]);
  });

  it('removes the test and its screenshots when the stream leaves the ticket', async () => {
    const { harness } = await startWithTicketBranch();
    await publishText(harness, TWO_CASES);
    const address = await openPage(harness);
    const handTest = requireHandTest(harness);
    const picturesPath = `/api/tests/38/cases/${handTest.cases[0]?.key}/screenshots`;
    await sendToPage(address, picturesPath, { method: 'POST', body: PNG });
    const folder = join(dirname(harness.databasePath), 'hand-tests/38');
    const hadScreenshots = existsSync(folder);

    await freeStreamByNumber(harness, '1');

    expect(hadScreenshots).toBe(true);
    expect(findHandTest(harness)).toBeUndefined();
    expect(existsSync(folder)).toBe(false);
  });
});
