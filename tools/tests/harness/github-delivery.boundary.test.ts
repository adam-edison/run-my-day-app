import { describe, expect, it } from 'vitest';

import { checkStreams } from '../../harness/stream-check';
import { deliverMessage, readStreams } from '../../harness/stream-sessions';
import {
  makeGitHubComment,
  makeGitHubPull,
  minutesFromNow,
  readLastMessage,
  startIdleStreams,
} from '../_fixtures/harness/github';
import {
  answerGitHub,
  changeFakeSession,
  endFailureForSession,
  failForSession,
  listClaudeCalls,
} from '../_fixtures/harness/harness';

const ONE_TICKET = { 38: 'Scan folders' };
const SESSION_NAME = '#38 Scan folders';
const PULL_URL = 'https://github.com/o/r/pull/801';
const TICKET_COMMENT = 'https://github.com/o/r/issues/38#issuecomment-4';
const NO_SESSION = {
  stream: 9,
  tag: 'none',
  sessionId: 'none',
  wasWorking: false,
  isReconnectWaiting: false,
  options: null,
};

describe('delivering GitHub posts to a stream', () => {
  describe('when a review holds no text of its own', () => {
    it('leaves the stream alone, because its line comments come on their own', async () => {
      const harness = await startIdleStreams(ONE_TICKET);
      const emptyReview = {
        user: { login: 'developer' },
        body: '',
        submitted_at: minutesFromNow(-1),
        html_url: `${PULL_URL}#pullrequestreview-2`,
      };
      answerGitHub(harness, {
        pulls: [makeGitHubPull(PULL_URL)],
        'pulls/801/reviews': [emptyReview],
      });

      const lines = await checkStreams(harness);

      expect(lines).toEqual([]);
    });
  });

  describe('when the branch of the ticket was deleted and the developer commented on a commit', () => {
    it('still wakes the stream for the comment on the ticket', async () => {
      const harness = await startIdleStreams(ONE_TICKET);
      const commitComment = {
        ...makeGitHubComment('developer', 'https://github.com/o/r/commit/abc123#commitcomment-5'),
        commit_id: 'abc123',
      };
      answerGitHub(harness, {
        failing: ['compare/main...38-scan-folders'],
        branches: [{ name: '38-scan-folders' }],
        comments: [commitComment],
        'issues/38/comments': [makeGitHubComment('developer', TICKET_COMMENT)],
      });

      await checkStreams(harness);

      expect(await readLastMessage(harness)).toContain(
        `1. ${TICKET_COMMENT}\nThe developer wrote:\nPlease rename it.\n`
      );
    });
  });

  describe('when the session starts working just before the new posts arrive', () => {
    it('leaves the session alone and reports that it is busy', async () => {
      const harness = await startIdleStreams(ONE_TICKET);
      const [stream] = await readStreams(harness);
      await changeFakeSession(harness, SESSION_NAME, { state: 'working' });

      const delivery = await deliverMessage(harness, stream?.saved ?? NO_SESSION, 'New posts');

      expect(delivery).toBe('busy');
      expect(await listClaudeCalls(harness, 'stop')).toEqual([]);
    });
  });

  describe('when a program of the session still runs in the background', () => {
    it('leaves the session alone, and delivers the new posts once the program ends', async () => {
      const harness = await startIdleStreams(ONE_TICKET);
      await changeFakeSession(harness, SESSION_NAME, { state: 'blocked', status: 'busy' });
      answerGitHub(harness, {
        'issues/38/comments': [makeGitHubComment('developer', TICKET_COMMENT)],
      });

      const linesWhileBusy = await checkStreams(harness);
      const stopsWhileBusy = await listClaudeCalls(harness, 'stop');
      await changeFakeSession(harness, SESSION_NAME, { status: 'idle' });
      const linesWhenIdle = await checkStreams(harness);

      expect(linesWhileBusy).toEqual([]);
      expect(stopsWhileBusy).toEqual([]);
      expect(linesWhenIdle).toEqual(['Stream 1: woken with new posts from GitHub']);
    });
  });

  describe('when claude lists an idle session as working after a stop and a start', () => {
    it('wakes the stream with the new posts', async () => {
      const harness = await startIdleStreams(ONE_TICKET);
      await changeFakeSession(harness, SESSION_NAME, { state: 'working', status: 'idle' });
      answerGitHub(harness, {
        'issues/38/comments': [makeGitHubComment('developer', TICKET_COMMENT)],
      });

      const lines = await checkStreams(harness);

      expect(lines).toEqual(['Stream 1: woken with new posts from GitHub']);
      expect(await readLastMessage(harness)).toContain(`1. ${TICKET_COMMENT}\n`);
    });
  });

  describe('when the session does not stop for the new posts', () => {
    it('gives the reason, and delivers the same posts at the next check', async () => {
      const harness = await startIdleStreams(ONE_TICKET);
      answerGitHub(harness, {
        'issues/38/comments': [makeGitHubComment('developer', TICKET_COMMENT)],
      });
      await failForSession(harness, 'stop', SESSION_NAME);

      const failedLines = await checkStreams(harness);
      await endFailureForSession(harness, 'stop', SESSION_NAME);
      const retriedLines = await checkStreams(harness);

      expect(failedLines).toHaveLength(1);
      expect(failedLines[0]).toMatch(/^Stream 1: its session did not stop\. /);
      expect(retriedLines).toEqual(['Stream 1: woken with new posts from GitHub']);
    });
  });
});
