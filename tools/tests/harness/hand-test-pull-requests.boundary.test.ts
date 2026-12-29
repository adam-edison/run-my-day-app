import { describe, expect, it } from 'vitest';

import { updateMergeReadiness } from '../../harness/hand-tests/merge-readiness-updates';
import { checkStreams } from '../../harness/stream-check';
import {
  makeGitHubPull,
  makeMergedGitHubPull,
  makePullReadinessAnswer,
} from '../_fixtures/harness/github';
import {
  markCase,
  publishText,
  readPageList,
  requireHandTest,
  startWithOpenPullRequest,
  submitTest,
  TWO_CASES,
} from '../_fixtures/harness/hand-tests';
import { answerGitHub, changeFakeSession, findFakeSession } from '../_fixtures/harness/harness';
import { waitForDeveloper, writeByStream } from '../_fixtures/harness/transcripts';

const SESSION = '#38 Scan folders';
const PULL_URL = 'https://github.com/o/r/pull/801';
const PULL_REQUEST = {
  ticketNumber: 38,
  title: 'Scan folders',
  number: 801,
  address: PULL_URL,
  readiness: 'ready',
};

describe('the pull requests at the top of the hand test page', () => {
  it('lists the pull request of a ticket without a hand test once its stream is done', async () => {
    const { harness, address } = await startWithOpenPullRequest(PULL_URL);
    await changeFakeSession(harness, SESSION, { state: 'working' });
    const whileWorking = await readPageList(address);
    await changeFakeSession(harness, SESSION, { state: 'done' });

    const whenDone = await readPageList(address);

    expect(whileWorking).toEqual({ pullRequests: [], questions: [], tests: [] });
    expect(whenDone).toEqual({ pullRequests: [PULL_REQUEST], questions: [], tests: [] });
  });

  it('remembers after a restart whether the stream was done or waited for an answer', async () => {
    const { harness, address } = await startWithOpenPullRequest(PULL_URL);
    const restarted = { state: 'working', status: 'idle' };
    await changeFakeSession(harness, SESSION, restarted);
    await checkStreams(harness);
    const afterDone = await readPageList(address);
    await changeFakeSession(harness, SESSION, { state: 'blocked' });
    await checkStreams(harness);
    await changeFakeSession(harness, SESSION, restarted);

    const afterQuestion = await readPageList(address);

    expect(afterDone.pullRequests).toEqual([PULL_REQUEST]);
    expect(afterQuestion.pullRequests).toEqual([]);
  });

  it('moves a submitted hand test to its pull request once the stream handled the results', async () => {
    const { harness, address } = await startWithOpenPullRequest(PULL_URL);
    await publishText(harness, TWO_CASES);
    const whileTestWaits = await readPageList(address);
    await markCase(address, requireHandTest(harness), { number: 1, result: 'passed' });
    await submitTest(address, requireHandTest(harness));
    const whileUndelivered = await readPageList(address);
    await checkStreams(harness);
    const whileWorking = await readPageList(address);
    await changeFakeSession(harness, SESSION, { state: 'done' });

    const whenDone = await readPageList(address);

    expect(whileTestWaits).toMatchObject({ pullRequests: [], tests: [{ ticketNumber: 38 }] });
    expect(whileUndelivered).toMatchObject({ pullRequests: [], tests: [{ ticketNumber: 38 }] });
    expect(whileWorking).toMatchObject({ pullRequests: [], tests: [{ progress: 'working' }] });
    expect(whenDone).toMatchObject({
      pullRequests: [{ ...PULL_REQUEST, test: { submission: { passed: 1 } } }],
      tests: [],
    });
  });

  it('keeps the hand test and its chat in place while the stream waits for an answer', async () => {
    const { harness, address } = await startWithOpenPullRequest(PULL_URL);
    await publishText(harness, TWO_CASES);
    await markCase(address, requireHandTest(harness), { number: 1, result: 'passed' });
    await submitTest(address, requireHandTest(harness));
    await checkStreams(harness);
    await changeFakeSession(harness, SESSION, { state: 'blocked', status: 'idle' });
    const { id } = await findFakeSession(harness, SESSION);

    const list = await readPageList(address);

    expect(list).toMatchObject({
      pullRequests: [],
      tests: [{ progress: 'answered', chatAddress: `https://claude.ai/code/session_${id}` }],
    });
  });

  it('lists the pull request in place of a question that only asks for its merge', async () => {
    const { harness, address } = await startWithOpenPullRequest(PULL_URL);
    const mergeQuestion = 'Can you approve and merge pull request #801?';
    await waitForDeveloper(harness, [writeByStream('merge', mergeQuestion)]);
    const whileReady = await readPageList(address);
    answerGitHub(harness, { 'POST graphql': makePullReadinessAnswer('MERGEABLE', 'PENDING') });
    await updateMergeReadiness(harness);
    const whileChecking = await readPageList(address);
    await waitForDeveloper(harness, [writeByStream('other', `${mergeQuestion} Which sound?`)]);

    const withOtherQuestion = await readPageList(address);

    expect(whileReady).toEqual({ pullRequests: [PULL_REQUEST], questions: [], tests: [] });
    expect(whileChecking).toMatchObject({
      pullRequests: [{ readiness: 'checking' }],
      questions: [],
    });
    expect(withOtherQuestion).toMatchObject({
      pullRequests: [],
      questions: [{ question: { id: 'other' } }],
    });
  });

  it('no longer lists a pull request after it merges, or after it closes without a merge', async () => {
    const merged = await startWithOpenPullRequest(PULL_URL);
    const closed = await startWithOpenPullRequest(PULL_URL);
    const closedAt = '2026-01-02T00:00:00Z';
    const closedPull = makeGitHubPull(PULL_URL, { state: 'closed', closed_at: closedAt });
    answerGitHub(merged.harness, { pulls: [makeMergedGitHubPull(PULL_URL)] });
    answerGitHub(closed.harness, { pulls: [closedPull] });

    await checkStreams(merged.harness);
    await checkStreams(closed.harness);
    await changeFakeSession(merged.harness, SESSION, { state: 'done' });
    await changeFakeSession(closed.harness, SESSION, { state: 'done' });

    expect((await readPageList(merged.address)).pullRequests).toEqual([]);
    expect((await readPageList(closed.address)).pullRequests).toEqual([]);
  });
});
