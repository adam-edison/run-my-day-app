import { describe, expect, it } from 'vitest';

import { checkStreams } from '../../harness/stream-check';
import {
  makeGitHubComment,
  makeGitHubPull,
  readLastMessage,
  startIdleStreams,
} from '../_fixtures/harness/github';
import { answerGitHub } from '../_fixtures/harness/harness';

const ONE_TICKET = { 38: 'Scan folders' };
const PULL_URL = 'https://github.com/o/r/pull/801';

describe('telling a stream where a line comment stands', () => {
  it.each([
    { fields: { path: 'a.ts', line: 92, side: 'RIGHT' }, place: 'a.ts, line 92' },
    {
      fields: { path: 'a.ts', line: 92, start_line: 90, side: 'RIGHT' },
      place: 'a.ts, lines 90 to 92',
    },
    {
      fields: { path: 'a.ts', line: 7, start_line: 5, side: 'LEFT' },
      place: 'a.ts, lines 5 to 7 of an older version',
    },
    {
      fields: { path: 'a.ts', line: null, original_line: 12, side: 'RIGHT' },
      place: 'a.ts, line 12 of an older version',
    },
    { fields: { path: 'a.ts', line: null, original_line: null }, place: 'a.ts' },
  ])('says "$place"', async ({ fields, place }) => {
    const harness = await startIdleStreams(ONE_TICKET);
    const comment = { ...makeGitHubComment('developer', 'line-comment'), id: 3, ...fields };
    await answerGitHub(harness, {
      pulls: [makeGitHubPull(PULL_URL)],
      'pulls/801/comments': [comment],
    });

    await checkStreams(harness);

    expect(await readLastMessage(harness)).toContain(
      `1. line-comment\nOn ${place}\nThe developer wrote:\nPlease rename it.\n`
    );
  });
});

describe('waking a stream for a reply in an older thread', () => {
  it('gives the new reply once, with the older comments before it', async () => {
    const harness = await startIdleStreams(ONE_TICKET);
    const first = {
      ...makeGitHubComment('developer', 'first', 'Rename it.'),
      id: 3,
      created_at: '2025-06-01T00:00:00Z',
    };
    const reply = { ...makeGitHubComment('developer', 'reply', 'To posts.'), id: 4 };
    await answerGitHub(harness, {
      pulls: [makeGitHubPull(PULL_URL)],
      'pulls/801/comments': [first, { ...reply, in_reply_to_id: 3 }],
    });

    await checkStreams(harness);

    const message = await readLastMessage(harness);
    expect(message).toContain(
      '1. reply\nEarlier in this thread, the developer wrote:\nRename it.\n' +
        'The developer wrote:\nTo posts.\n'
    );
    expect(message).not.toContain('2. ');
  });
});
