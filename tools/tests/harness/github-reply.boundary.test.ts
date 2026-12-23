import { describe, expect, it } from 'vitest';

import { replyOnGitHub } from '../../harness/github-reply';
import { listGitHubReplies } from '../_fixtures/harness/github';
import { answerGitHub, createHarness } from '../_fixtures/harness/harness';

const PULL_URL = 'https://github.com/o/r/pull/801';
const LINK_PROBLEM = 'Give the link of the GitHub post to reply to';

describe('replying on GitHub', () => {
  it.each([
    { link: `${PULL_URL}#issuecomment-1`, path: 'issues/801/comments' },
    { link: `${PULL_URL}#pullrequestreview-2`, path: 'issues/801/comments' },
    { link: PULL_URL, path: 'issues/801/comments' },
    { link: 'https://github.com/o/r/issues/38#issuecomment-4', path: 'issues/38/comments' },
    {
      link: 'https://github.com/o/r/commit/abc123#commitcomment-5',
      path: 'commits/abc123/comments',
    },
    { link: `${PULL_URL}#discussion_r3`, path: 'pulls/801/comments/3/replies' },
  ])('posts the reply to $link at $path, with the hidden line', async ({ link, path }) => {
    const harness = await createHarness('exit 1');
    await answerGitHub(harness, { 'pulls/comments/3': { id: 3 } });

    const result = await replyOnGitHub(harness, { link, text: "It's `done`.\n" });

    expect(result).toBe('Replied: https://github.com/o/r/new-reply');
    expect(await listGitHubReplies(harness)).toEqual([
      { path, body: "It's `done`.\n\n<!-- run-my-day-harness -->" },
    ]);
  });

  describe('when the line comment is itself a reply', () => {
    it('posts to the first comment of the thread', async () => {
      const harness = await createHarness('exit 1');
      await answerGitHub(harness, { 'pulls/comments/4': { id: 4, in_reply_to_id: 3 } });

      await replyOnGitHub(harness, { link: `${PULL_URL}#discussion_r4`, text: 'Done.' });

      const [reply] = await listGitHubReplies(harness);
      expect(reply?.path).toBe('pulls/801/comments/3/replies');
    });
  });

  it.each([
    { link: undefined, text: 'Done.', problem: LINK_PROBLEM },
    { link: 'https://example.com/pull/801', text: 'Done.', problem: LINK_PROBLEM },
    { link: PULL_URL, text: ' ', problem: 'Give the text of the reply on standard input' },
  ])('posts nothing for the link $link with the text "$text"', async ({ link, text, problem }) => {
    const harness = await createHarness('exit 1');

    await expect(replyOnGitHub(harness, { link, text })).rejects.toThrow(problem);
    expect(await listGitHubReplies(harness)).toEqual([]);
  });
});
