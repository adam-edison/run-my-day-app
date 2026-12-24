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
  changeBuildOrder,
  failGitHub,
  findFakeSession,
  listFakeSessions,
} from '../_fixtures/harness/harness';
import { listGitHubCalls } from '../_fixtures/harness/program-calls';

const ONE_TICKET = { 38: 'Scan folders' };
const TWO_TICKETS = { 38: 'Scan folders', 267: 'Show tasks' };
const PULL_URL = 'https://github.com/o/r/pull/801';

describe('watching GitHub for merges and closed tickets', () => {
  describe('when the pull request merges', () => {
    it('frees the stream, stops its session, and starts a session for the next ticket', async () => {
      const harness = await startIdleStreams(TWO_TICKETS);
      const { id } = await findFakeSession(harness, '#38 Scan folders');
      answerGitHub(harness, { pulls: [makeMergedGitHubPull(PULL_URL)] });
      changeBuildOrder(harness, { 267: 'Show tasks', 399: 'Keep a run' });

      const lines = await checkStreams(harness);

      const sessions = await listFakeSessions(harness);
      expect(lines).toEqual([
        'Stream 1: freed, because its pull request #801 merged',
        'Stream 1 on the MacBook Pro: started #399 Keep a run',
      ]);
      expect(sessions.find(session => session.id === id)?.state).toBe('stopped');
      expect(await listStreams(harness)).toContain('Stream 1 on the MacBook Pro: #399 Keep a run');
    });
  });

  describe('when the pull request merges and its ticket stays open', () => {
    it('gives the ticket a new session once, and the old merge does not free it again', async () => {
      const harness = await startIdleStreams(ONE_TICKET);
      answerGitHub(harness, { pulls: [makeMergedGitHubPull(PULL_URL)] });

      const firstLines = await checkStreams(harness);
      const secondLines = await checkStreams(harness);

      expect(firstLines).toEqual([
        'Stream 1: freed, because its pull request #801 merged',
        'Stream 1 on the MacBook Pro: started #38 Scan folders',
      ]);
      expect(secondLines).toEqual([]);
    });
  });

  describe('when no ticket can be picked for the freed stream', () => {
    it('leaves it free, and a later check gives it a ticket', async () => {
      const harness = await startIdleStreams(ONE_TICKET);
      answerGitHub(harness, { pulls: [makeMergedGitHubPull(PULL_URL)] });
      changeBuildOrder(harness, {});

      const firstLines = await checkStreams(harness);
      changeBuildOrder(harness, { 399: 'Keep a run' });
      const secondLines = await checkStreams(harness);

      expect(firstLines).toEqual(['Stream 1: freed, because its pull request #801 merged']);
      expect(secondLines).toEqual(['Stream 1 on the MacBook Pro: started #399 Keep a run']);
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
    it('frees the stream', async () => {
      const harness = await startIdleStreams(ONE_TICKET);
      answerGitHub(harness, { 'issues/38': makeIssue(38, { state: 'closed' }) });
      changeBuildOrder(harness, {});

      const lines = await checkStreams(harness);

      expect(lines).toEqual(['Stream 1: freed, because its ticket is closed']);
      expect(await listStreams(harness)).toContain('Stream 1 on the MacBook Pro: free');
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

  describe('when a pull request merges and the next ticket starts', () => {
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
