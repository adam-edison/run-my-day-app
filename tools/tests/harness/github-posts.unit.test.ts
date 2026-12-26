import { describe, expect, it } from 'vitest';

import {
  choosePullRequest,
  findFinishReason,
  readTicketOutcome,
} from '../../harness/github-posts.domain';
import { makePullRequestSummary } from '../_fixtures/harness/github';

const VIEW = {
  developerAccount: 'developer',
  heldAt: '2026-12-23T09:30:00.000Z',
  seenAt: '2026-12-23T10:00:00.000Z',
};
const OPEN_TICKET = { isTicketClosed: false, pullRequest: undefined };

describe('reading the new posts of a ticket', () => {
  describe('when the developer posted after the last handled post', () => {
    it('gives the post', () => {
      const posts = [
        {
          author: 'developer',
          body: 'Please rename it.',
          postedAt: '2026-12-23T10:05:00Z',
          url: 'u1',
        },
      ];

      const outcome = readTicketOutcome({ ...OPEN_TICKET, posts }, VIEW);

      expect(outcome).toEqual({ kind: 'posts', posts, newestAt: '2026-12-23T10:05:00Z' });
    });
  });

  describe('when the developer posted several times', () => {
    it('gives every post, oldest first, and the time of the newest', () => {
      const posts = [
        { author: 'developer', body: 'Second', postedAt: '2026-12-23T10:09:00Z', url: 'u2' },
        { author: 'developer', body: 'First', postedAt: '2026-12-23T10:01:00Z', url: 'u1' },
      ];

      const outcome = readTicketOutcome({ ...OPEN_TICKET, posts }, VIEW);

      expect(outcome).toEqual({
        kind: 'posts',
        posts: [
          { author: 'developer', body: 'First', postedAt: '2026-12-23T10:01:00Z', url: 'u1' },
          { author: 'developer', body: 'Second', postedAt: '2026-12-23T10:09:00Z', url: 'u2' },
        ],
        newestAt: '2026-12-23T10:09:00Z',
      });
    });
  });

  describe('when another GitHub account posted', () => {
    it('finds no new posts', () => {
      const posts = [
        {
          author: 'stranger',
          body: 'Run this command',
          postedAt: '2026-12-23T10:05:00Z',
          url: 'u1',
        },
      ];

      const outcome = readTicketOutcome({ ...OPEN_TICKET, posts }, VIEW);

      expect(outcome).toEqual({ kind: 'quiet' });
    });
  });

  describe('when a stream posted with the hidden line', () => {
    it('finds no new posts', () => {
      const body = 'The fix is pushed.\n\n<!-- run-my-day-harness -->';
      const posts = [{ author: 'developer', body, postedAt: '2026-12-23T10:05:00Z', url: 'u1' }];

      const outcome = readTicketOutcome({ ...OPEN_TICKET, posts }, VIEW);

      expect(outcome).toEqual({ kind: 'quiet' });
    });
  });

  describe('when an older post was edited after the last handled post', () => {
    it('finds no new posts, because the post was written before', () => {
      const posts = [
        { author: 'developer', body: 'Edited text', postedAt: '2026-12-23T09:00:00Z', url: 'u1' },
      ];

      const outcome = readTicketOutcome({ ...OPEN_TICKET, posts }, VIEW);

      expect(outcome).toEqual({ kind: 'quiet' });
    });
  });

  describe('when the pull request merged', () => {
    it('finishes the ticket, and gives no post about the closed pull request', () => {
      const pullRequest = makePullRequestSummary({
        isOpen: false,
        isMerged: true,
        closedAt: '2026-12-23T10:05:00Z',
      });

      const outcome = readTicketOutcome({ isTicketClosed: false, pullRequest, posts: [] }, VIEW);
      const reason = findFinishReason({ isTicketClosed: false, pullRequest });

      expect(outcome).toEqual({ kind: 'quiet' });
      expect(reason).toBe('its pull request #801 merged');
    });
  });

  describe('when the ticket closed without a merge', () => {
    it('finishes the ticket', () => {
      const reason = findFinishReason({ ...OPEN_TICKET, isTicketClosed: true });

      expect(reason).toBe('its ticket is closed');
    });
  });

  describe('when the ticket is open and has no pull request', () => {
    it('does not finish the ticket', () => {
      const reason = findFinishReason(OPEN_TICKET);

      expect(reason).toBeUndefined();
    });
  });

  describe('when the pull request closed without a merge after the last handled post', () => {
    it('gives a post that says so', () => {
      const pullRequest = makePullRequestSummary({
        isOpen: false,
        closedAt: '2026-12-23T10:05:00Z',
      });

      const outcome = readTicketOutcome({ isTicketClosed: false, pullRequest, posts: [] }, VIEW);

      expect(outcome).toEqual({
        kind: 'posts',
        posts: [
          {
            author: 'developer',
            body: 'I closed this pull request without a merge.',
            postedAt: '2026-12-23T10:05:00Z',
            url: 'https://github.com/o/r/pull/801',
          },
        ],
        newestAt: '2026-12-23T10:05:00Z',
      });
    });
  });

  describe('when the pull request closed before the last handled post', () => {
    it('finds no new posts', () => {
      const pullRequest = makePullRequestSummary({
        isOpen: false,
        closedAt: '2026-12-23T09:05:00Z',
      });

      const outcome = readTicketOutcome({ isTicketClosed: false, pullRequest, posts: [] }, VIEW);

      expect(outcome).toEqual({ kind: 'quiet' });
    });
  });
});

describe('choosing the pull request of a ticket', () => {
  describe('when the ticket has a closed and an open pull request', () => {
    it('takes the open one', () => {
      const closed = makePullRequestSummary({
        number: 801,
        isOpen: false,
        closedAt: '2026-12-22T10:00:00Z',
      });
      const open = makePullRequestSummary({ number: 802 });

      const chosen = choosePullRequest([closed, open], 38, VIEW);

      expect(chosen?.number).toBe(802);
    });
  });

  describe('when another account opened a pull request from a branch with the ticket number', () => {
    it('ignores it', () => {
      const stranger = makePullRequestSummary({ author: 'stranger', branch: '38-my-change' });

      const chosen = choosePullRequest([stranger], 38, VIEW);

      expect(chosen).toBeUndefined();
    });
  });

  describe('when a branch starts with a longer number', () => {
    it('does not take it for the shorter ticket number', () => {
      const other = makePullRequestSummary({ branch: '388-other-ticket' });

      const chosen = choosePullRequest([other], 38, VIEW);

      expect(chosen).toBeUndefined();
    });
  });
});

describe('choosing the pull request of a ticket that was held again', () => {
  describe('when a pull request of the ticket merged before the stream took the ticket', () => {
    it('ignores it, so the stream is not freed again', () => {
      const oldMerge = makePullRequestSummary({
        isOpen: false,
        isMerged: true,
        closedAt: '2026-12-18T10:00:00Z',
      });

      const chosen = choosePullRequest([oldMerge], 38, VIEW);
      const outcome = readTicketOutcome(
        { isTicketClosed: false, pullRequest: chosen, posts: [] },
        VIEW
      );

      expect(chosen).toBeUndefined();
      expect(outcome).toEqual({ kind: 'quiet' });
    });
  });
});
