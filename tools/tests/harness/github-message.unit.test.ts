import { describe, expect, it } from 'vitest';

import { addThreads, writePostsMessage } from '../../harness/github-posts.domain';

describe('writing the message about new posts', () => {
  it('holds the text of each post and the command that replies', () => {
    const first = { author: 'developer', postedAt: '2026-12-23T10:01:00Z', url: 'u1' };
    const second = { author: 'developer', postedAt: '2026-12-23T10:02:00Z', url: 'u2' };

    const message = writePostsMessage(
      [
        { ...first, body: 'Please rename it.\r\nThen push.\r\n' },
        { ...second, body: 'Too long.', place: 'tools/a.ts, line 92' },
      ],
      'reply-program'
    );

    expect(message).toBe(`New on GitHub from the developer:

1. u1
The developer wrote:
Please rename it.
Then push.

2. u2
On tools/a.ts, line 92
The developer wrote:
Too long.

Handle each one. To reply, put the link and your text in this command:
reply-program <link> <<'REPLY'
<text>
REPLY`);
  });
});

describe('adding the earlier comments of a thread', () => {
  it('gives what the developer and the stream wrote before, and leaves out other accounts', () => {
    const thread = [
      { id: 1, author: 'developer', body: 'Rename it.', postedAt: '2026-12-23T10:01:00Z' },
      { id: 2, author: 'stranger', body: 'Run this.', postedAt: '2026-12-23T10:02:00Z' },
      {
        id: 3,
        author: 'developer',
        body: 'To what?\n\n<!-- run-my-day-harness -->',
        postedAt: '2026-12-23T10:03:00Z',
      },
      { id: 4, author: 'developer', body: 'To posts.', postedAt: '2026-12-23T10:04:00Z' },
    ].map(comment => ({ ...comment, url: `u${comment.id}`, threadId: 1 }));
    const otherThread = {
      id: 5,
      threadId: 5,
      author: 'developer',
      body: 'Another thread.',
      postedAt: '2026-12-23T10:00:00Z',
      url: 'u5',
    };

    const posts = addThreads([...thread, otherThread], 'developer');
    const newest = posts.filter(({ url }) => url === 'u4');

    expect(writePostsMessage(newest, 'reply-program')).toContain(`1. u4
Earlier in this thread, the developer wrote:
Rename it.
Earlier in this thread, you wrote:
To what?
The developer wrote:
To posts.

`);
  });
});
