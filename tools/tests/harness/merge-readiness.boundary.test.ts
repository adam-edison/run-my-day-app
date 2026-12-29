import { describe, expect, it } from 'vitest';

import { updateMergeReadiness } from '../../harness/hand-tests/merge-readiness-updates';
import { checkStreams } from '../../harness/stream-check';
import { makePullReadinessAnswer, readLastMessage } from '../_fixtures/harness/github';
import {
  markCase,
  publishText,
  readPageList,
  requireHandTest,
  startWithOpenPullRequest,
  submitTest,
  TWO_CASES,
} from '../_fixtures/harness/hand-tests';
import { answerGitHub, changeFakeSession } from '../_fixtures/harness/harness';

const SESSION = '#38 Scan folders';
const PULL_URL = 'https://github.com/o/r/pull/801';
const WOKEN = ['Stream 1: woken with a hand test message'];

describe('whether an open pull request can merge', { timeout: 15_000 }, () => {
  it.each([
    { mergeable: 'MERGEABLE', checks: 'SUCCESS', readiness: 'ready' },
    { mergeable: 'MERGEABLE', checks: 'PENDING', readiness: 'checking' },
    { mergeable: 'MERGEABLE', checks: null, readiness: 'checking' },
    { mergeable: 'UNKNOWN', checks: 'SUCCESS', readiness: 'checking' },
    { mergeable: 'MERGEABLE', checks: 'FAILURE', readiness: 'failed' },
    { mergeable: 'CONFLICTING', checks: 'SUCCESS', readiness: 'conflict' },
  ] as const)(
    'is $readiness when GitHub says $mergeable and its checks are $checks',
    async ({ mergeable, checks, readiness }) => {
      const { harness, address } = await startWithOpenPullRequest(PULL_URL);
      answerGitHub(harness, { 'POST graphql': makePullReadinessAnswer(mergeable, checks, 'def') });
      await changeFakeSession(harness, SESSION, { state: 'working' });

      await updateMergeReadiness(harness);
      await changeFakeSession(harness, SESSION, { state: 'done' });

      expect((await readPageList(address)).pullRequests).toMatchObject([{ readiness }]);
    }
  );

  it('asks the idle stream once for each commit to fix a failed check', async () => {
    const { harness } = await startWithOpenPullRequest(PULL_URL);
    answerGitHub(harness, { 'POST graphql': makePullReadinessAnswer('MERGEABLE', 'FAILURE') });

    await changeFakeSession(harness, SESSION, { state: 'working' });
    await updateMergeReadiness(harness);
    await changeFakeSession(harness, SESSION, { state: 'done' });
    const linesWhileBusy = await checkStreams(harness);
    await updateMergeReadiness(harness);
    const linesAfterFailure = await checkStreams(harness);
    const message = await readLastMessage(harness);
    await changeFakeSession(harness, SESSION, { state: 'done' });
    await updateMergeReadiness(harness);
    const linesAfterRepeat = await checkStreams(harness);
    answerGitHub(harness, {
      'POST graphql': makePullReadinessAnswer('MERGEABLE', 'FAILURE', 'next-commit'),
    });
    await updateMergeReadiness(harness);
    const linesAfterNextCommit = await checkStreams(harness);

    expect(linesWhileBusy).toEqual([]);
    expect(linesAfterFailure).toEqual(WOKEN);
    expect(message).toContain('A check of pull request #801 for #38 failed');
    expect(linesAfterRepeat).toEqual([]);
    expect(linesAfterNextCommit).toEqual(WOKEN);
  });

  it('asks the idle stream of a ticket without a hand test to solve a conflict', async () => {
    const { harness } = await startWithOpenPullRequest(PULL_URL);
    answerGitHub(harness, { 'POST graphql': makePullReadinessAnswer('CONFLICTING', 'SUCCESS') });
    await changeFakeSession(harness, SESSION, { state: 'done' });

    await updateMergeReadiness(harness);

    expect(await checkStreams(harness)).toEqual(WOKEN);
    expect(await readLastMessage(harness)).toContain('The newest main conflicts with the branch');
  });

  it('leaves the conflict of a submitted hand test to the check of its branch', async () => {
    const { harness, address } = await startWithOpenPullRequest(PULL_URL);
    await publishText(harness, TWO_CASES, { needsApp: false });
    await markCase(address, requireHandTest(harness), { number: 1, result: 'passed' });
    await submitTest(address, requireHandTest(harness));
    await checkStreams(harness);
    await changeFakeSession(harness, SESSION, { state: 'done' });
    answerGitHub(harness, { 'POST graphql': makePullReadinessAnswer('CONFLICTING', 'SUCCESS') });

    await updateMergeReadiness(harness);

    expect(await checkStreams(harness)).toEqual([]);
    expect((await readPageList(address)).pullRequests).toMatchObject([{ readiness: 'conflict' }]);
  });
});
