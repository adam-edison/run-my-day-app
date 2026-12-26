import { describe, expect, it } from 'vitest';

import { checkStreams } from '../../harness/stream-check';
import { listStreams } from '../../harness/stream-status';
import { makeIssue } from '../_fixtures/github/answers';
import {
  makeGitHubComment,
  makeGitHubPull,
  makeMergedGitHubPull,
  minutesFromNow,
  readLastMessage,
  startIdleStreams,
} from '../_fixtures/harness/github';
import {
  answerGitHub,
  changeFakeSession,
  failGitHub,
  findFakeSession,
} from '../_fixtures/harness/harness';
import { listGitHubCalls } from '../_fixtures/harness/program-calls';

const ONE_TICKET = { 38: 'Scan folders' };
const TWO_TICKETS = { 38: 'Scan folders', 267: 'Show tasks' };
const SESSION_NAME = '#38 Scan folders';
const IDLE = { state: 'done', startedAt: 0 };
const PULL_URL = 'https://github.com/o/r/pull/801';

describe('watching GitHub for merges and closed tickets', () => {
  describe('when the pull request merges', () => {
    it('keeps the session and its ticket, and tells the session once', async () => {
      const harness = await startIdleStreams(ONE_TICKET);
      answerGitHub(harness, { pulls: [makeMergedGitHubPull(PULL_URL)] });

      const firstLines = await checkStreams(harness);
      const message = await readLastMessage(harness);
      await changeFakeSession(harness, SESSION_NAME, IDLE);
      const secondLines = await checkStreams(harness);

      const { pid } = await findFakeSession(harness, SESSION_NAME);
      expect(firstLines).toEqual(['Stream 1: woken with the end of its ticket']);
      expect(message).toContain('#38 is finished, because its pull request #801 merged.');
      expect(message).toContain(
        `${harness.repositoryFolder}/tools/harness/run-harness-done.script.ts`
      );
      expect(secondLines).toEqual([]);
      expect(pid).toBeTypeOf('number');
      expect(await listStreams(harness)).toContain('Stream 1 on the MacBook Pro: #38 Scan folders');
    });
  });

  describe('when the pull request merges while the session works', () => {
    it('tells the session at the first check after its work ends', async () => {
      const harness = await startIdleStreams(ONE_TICKET);
      await changeFakeSession(harness, SESSION_NAME, { state: 'working' });
      answerGitHub(harness, { pulls: [makeMergedGitHubPull(PULL_URL)] });

      const busyLines = await checkStreams(harness);
      await changeFakeSession(harness, SESSION_NAME, IDLE);
      const idleLines = await checkStreams(harness);

      expect(busyLines).toEqual([]);
      expect(idleLines).toEqual(['Stream 1: woken with the end of its ticket']);
    });
  });

  describe('when the pull request merges while the session does not run', () => {
    it('wakes the session with the end of its ticket', async () => {
      const harness = await startIdleStreams(ONE_TICKET);
      await changeFakeSession(harness, SESSION_NAME, { pid: undefined, state: 'stopped' });
      answerGitHub(harness, { pulls: [makeMergedGitHubPull(PULL_URL)] });

      const lines = await checkStreams(harness);

      expect(lines).toEqual([
        'Stream 1: woken, because its session was not running, with the end of its ticket',
      ]);
    });
  });

  describe('when the developer posts after the merge', () => {
    it('still wakes the session with the post', async () => {
      const harness = await startIdleStreams(ONE_TICKET);
      answerGitHub(harness, { pulls: [makeMergedGitHubPull(PULL_URL)] });
      await checkStreams(harness);
      await changeFakeSession(harness, SESSION_NAME, IDLE);
      answerGitHub(harness, {
        'issues/38/comments': [makeGitHubComment('developer', 'late-comment')],
      });

      const lines = await checkStreams(harness);

      expect(lines).toEqual(['Stream 1: woken with new posts from GitHub']);
      expect(await readLastMessage(harness)).not.toContain('#38 is finished');
    });
  });

  describe('when a merged ticket opens again and closes once more', () => {
    it('counts as unfinished while it is open, and tells the session a second time', async () => {
      const harness = await startIdleStreams(ONE_TICKET);
      answerGitHub(harness, {
        pulls: [makeMergedGitHubPull(PULL_URL)],
        'issues/38': makeIssue(38, { state: 'closed' }),
      });
      await checkStreams(harness);
      await changeFakeSession(harness, SESSION_NAME, IDLE);
      answerGitHub(harness, { 'issues/38': makeIssue(38) });
      const openLines = [...(await checkStreams(harness)), ...(await checkStreams(harness))];
      const openStatus = await listStreams(harness);
      answerGitHub(harness, { 'issues/38': makeIssue(38, { state: 'closed' }) });

      const closedLines = await checkStreams(harness);

      expect(openLines).toEqual([]);
      expect(openStatus).not.toContain('finished');
      expect(closedLines).toEqual(['Stream 1: woken with the end of its ticket']);
    });
  });

  describe('when a closed ticket opens again and closes once more', () => {
    it('tells the session a second time', async () => {
      const harness = await startIdleStreams(ONE_TICKET);
      answerGitHub(harness, { 'issues/38': makeIssue(38, { state: 'closed' }) });
      await checkStreams(harness);
      await changeFakeSession(harness, SESSION_NAME, IDLE);
      answerGitHub(harness, { 'issues/38': makeIssue(38) });
      const openLines = await checkStreams(harness);
      const openStatus = await listStreams(harness);
      answerGitHub(harness, { 'issues/38': makeIssue(38, { state: 'closed' }) });

      const closedLines = await checkStreams(harness);

      expect(openLines).toEqual([]);
      expect(openStatus).not.toContain('finished');
      expect(closedLines).toEqual(['Stream 1: woken with the end of its ticket']);
    });
  });

  describe('when the pull request closes without a merge', () => {
    it('wakes the stream with the link of the pull request, and the stream keeps its ticket', async () => {
      const harness = await startIdleStreams(ONE_TICKET);
      const closed = { state: 'closed', closed_at: minutesFromNow(-1) };
      answerGitHub(harness, { pulls: [makeGitHubPull(PULL_URL, closed)] });

      const lines = await checkStreams(harness);

      expect(lines).toEqual(['Stream 1: woken with new posts from GitHub']);
      expect(await readLastMessage(harness)).toContain(
        `1. ${PULL_URL}\nThe developer wrote:\nI closed this pull request without a merge.\n`
      );
      expect(await listStreams(harness)).toContain('Stream 1 on the MacBook Pro: #38 Scan folders');
    });
  });

  describe('when the ticket closes without a merge', () => {
    it('keeps the session, and tells it that the ticket is closed', async () => {
      const harness = await startIdleStreams(ONE_TICKET);
      answerGitHub(harness, { 'issues/38': makeIssue(38, { state: 'closed' }) });

      const lines = await checkStreams(harness);

      expect(lines).toEqual(['Stream 1: woken with the end of its ticket']);
      expect(await readLastMessage(harness)).toContain(
        '#38 is finished, because its ticket is closed.'
      );
      expect(await listStreams(harness)).toContain('Stream 1 on the MacBook Pro: #38 Scan folders');
    });
  });

  describe('when GitHub fails for one stream', () => {
    it('gives the reason, still wakes the other stream, and tries again at the next check', async () => {
      const harness = await startIdleStreams(TWO_TICKETS);
      answerGitHub(harness, {
        'issues/38/comments': [makeGitHubComment('developer', 'first-comment')],
        'issues/267/comments': [makeGitHubComment('developer', 'second-comment')],
      });

      failGitHub(harness, 'issues/38');

      const failedLines = await checkStreams(harness);
      answerGitHub(harness, { 'issues/38': makeIssue(38) });
      const retriedLines = await checkStreams(harness);

      expect(failedLines).toEqual([
        'Stream 1: GitHub failed: Bad Gateway',
        'Stream 2: woken with new posts from GitHub',
      ]);
      expect(retriedLines).toEqual(['Stream 1: woken with new posts from GitHub']);
    });
  });

  describe('when GitHub cannot be read at all', () => {
    it('gives the reason, and still checks the sessions', async () => {
      const harness = await startIdleStreams(ONE_TICKET);
      failGitHub(harness, '');

      const lines = await checkStreams(harness);

      expect(lines).toEqual(['GitHub failed: Bad Gateway']);
    });
  });

  describe('when a pull request merges', () => {
    it('never asks GitHub to merge anything', async () => {
      const harness = await startIdleStreams(TWO_TICKETS);
      answerGitHub(harness, {
        pulls: [makeMergedGitHubPull(PULL_URL)],
        'issues/267/comments': [makeGitHubComment('developer', 'second-comment')],
      });

      await checkStreams(harness);

      const calls = await listGitHubCalls(harness);
      expect(calls.length).toBeGreaterThan(0);
      expect(calls.filter(call => call.includes('merge'))).toEqual([]);
    });
  });
});
