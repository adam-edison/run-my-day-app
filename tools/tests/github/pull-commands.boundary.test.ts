import { describe, expect, it } from 'vitest';

import { runCommand } from '../../github/commands/run-command';
import { InTurn, makePull } from '../_fixtures/github/answers';
import { writeBodyFile } from '../_fixtures/github/body-file';
import { connectWithAnswers, listChanges } from '../_fixtures/github/connected-github';

const PULL_URL = 'https://github.com/o/r/pull/801';

describe('the pull request commands', () => {
  it('lists the pull requests of one branch with their states', async () => {
    const pulls = [
      makePull(801, { draft: true }),
      makePull(800, { state: 'closed', merged_at: '2026-12-24T10:00:00Z' }),
      makePull(799, { state: 'closed' }),
    ];
    const { github, fake } = await connectWithAnswers({ pulls });
    const options = ['--state', 'all', '--branch', '38-scan-folders'];

    const output = await runCommand(github, ['pulls', 'list', ...options]);

    expect(output).toBe(
      '#801 | draft | 38-scan-folders | Pull request 801\n' +
        '#800 | merged | 38-scan-folders | Pull request 800\n' +
        '#799 | closed | 38-scan-folders | Pull request 799'
    );
    expect(fake.requests[0]?.query).toMatchObject({ state: 'all', head: 'o:38-scan-folders' });
  });

  it('opens a pull request into the default branch, with its ticket number in the title', async () => {
    const { github, fake } = await connectWithAnswers({ 'POST pulls': makePull(801) });
    const path = await writeBodyFile('Closes #38');
    const text = ['--title', 'Scan folders', '--body-file', path];

    const output = await runCommand(github, ['pulls', 'open', '--branch', '38-scan', ...text]);

    expect(output).toBe(`Opened pull request #801: ${PULL_URL}`);
    expect(listChanges(fake)).toEqual([
      {
        method: 'POST',
        path: 'pulls',
        body: {
          title: '#38: Scan folders',
          body: 'Closes #38',
          head: '38-scan',
          base: 'main',
          draft: false,
        },
      },
    ]);
  });

  it.each([
    {
      commandArgs: ['edit', '801', '--title', 'New title'],
      body: { title: 'New title' },
      output: `Changed pull request #801: ${PULL_URL}`,
    },
    {
      commandArgs: ['close', '801'],
      body: { state: 'closed' },
      output: `Closed pull request #801: ${PULL_URL}`,
    },
  ])('changes a pull request with $commandArgs', async ({ commandArgs, body, output }) => {
    const { github, fake } = await connectWithAnswers({});

    const printed = await runCommand(github, ['pulls', ...commandArgs]);

    expect(printed).toBe(output);
    expect(listChanges(fake)).toEqual([{ method: 'PATCH', path: 'pulls/801', body }]);
  });

  it('marks a draft as ready for review', async () => {
    const answers = { 'pulls/801': makePull(801, { draft: true }) };
    const { github, fake } = await connectWithAnswers(answers);

    const output = await runCommand(github, ['pulls', 'ready', '801']);

    expect(output).toBe(`Pull request #801 is ready for review: ${PULL_URL}`);
    expect(listChanges(fake)).toEqual([
      {
        method: 'POST',
        path: 'graphql',
        body: {
          query: expect.stringContaining('markPullRequestReadyForReview') as string,
          variables: { pullRequest: 'pull-node-801' },
        },
      },
    ]);
  });

  it.each([
    { changes: {}, answer: 'Pull request #801 can merge.' },
    {
      changes: { mergeable: false, mergeable_state: 'dirty' },
      answer: 'Pull request #801 cannot merge. It conflicts with main.',
    },
    {
      changes: { mergeable_state: 'blocked' },
      answer:
        'Pull request #801 has no conflict, but it cannot merge yet. ' +
        'A check or a review is missing.',
    },
    {
      changes: { mergeable_state: 'unstable' },
      answer: 'Pull request #801 can merge, but a check failed or still runs.',
    },
    {
      changes: { state: 'closed', merged_at: '2026-12-24T10:00:00Z', mergeable: null },
      answer: 'Pull request #801 cannot merge. It is already merged.',
    },
  ])('says "$answer"', async ({ changes, answer }) => {
    const { github } = await connectWithAnswers({ 'pulls/801': makePull(801, changes) });

    const output = await runCommand(github, ['pulls', 'can-merge', '801']);

    expect(output).toBe(answer);
  });

  describe('when GitHub does not know yet whether it can merge', () => {
    it('asks again until it does', async () => {
      const unknown = makePull(801, { mergeable: null, mergeable_state: 'unknown' });
      const answers = { 'pulls/801': new InTurn(unknown, unknown, makePull(801)) };
      const { github, fake } = await connectWithAnswers(answers);

      const output = await runCommand(github, ['pulls', 'can-merge', '801']);

      expect(output).toBe('Pull request #801 can merge.');
      expect(fake.requests).toHaveLength(3);
    });
  });

  it('lists the changed files, and shows the diff', async () => {
    const file = { filename: 'a.ts', status: 'modified', additions: 3, deletions: 1 };
    const { github } = await connectWithAnswers({
      'pulls/801/files': [file],
      'pulls/801': new InTurn(makePull(801), makePull(801), 'diff --git a/a.ts b/a.ts\n'),
    });

    const files = await runCommand(github, ['pulls', 'files', '801']);
    const diff = await runCommand(github, ['pulls', 'diff', '801']);

    expect(files).toBe('a.ts | modified | +3 -1');
    expect(diff).toBe('diff --git a/a.ts b/a.ts');
  });

  it('shows the reviews', async () => {
    const review = {
      id: 5,
      user: { login: 'developer' },
      submitted_at: '2026-12-24T10:00:00Z',
      html_url: `${PULL_URL}#pullrequestreview-5`,
      body: 'Please rename it.',
      state: 'CHANGES_REQUESTED',
    };
    const { github } = await connectWithAnswers({ 'pulls/801/reviews': [review] });

    const output = await runCommand(github, ['reviews', 'list', '801']);

    expect(output).toBe(
      `Review 5 | developer | changes requested | 2026-12-24T10:00:00Z | ${PULL_URL}#pullrequestreview-5\n` +
        'Please rename it.'
    );
  });

  it('shows only the threads that are not resolved', async () => {
    const comment = {
      databaseId: 11,
      author: { login: 'developer' },
      createdAt: '2026-12-24T10:00:00Z',
      url: `${PULL_URL}#discussion_r11`,
      body: 'Rename it.',
    };
    const nodes = [
      { id: 't1', isResolved: false, path: 'a.ts', line: 4, comments: { nodes: [comment] } },
      { id: 't2', isResolved: true, path: 'b.ts', line: null, comments: { nodes: [] } },
    ];
    const reviewThreads = { pageInfo: { hasNextPage: false, endCursor: null }, nodes };
    const { github } = await connectWithAnswers({
      'POST graphql': { data: { repository: { pullRequest: { reviewThreads } } } },
    });

    const output = await runCommand(github, ['threads', 'list', '801', '--unresolved']);

    expect(output).toBe(
      'a.ts, line 4 | not resolved\n' +
        `Comment 11 | developer | 2026-12-24T10:00:00Z | ${PULL_URL}#discussion_r11\n` +
        'Rename it.'
    );
  });

  it('resolves the thread that holds a line comment', async () => {
    const comments = {
      nodes: [{ databaseId: 11, author: null, createdAt: '', url: '', body: '' }],
    };
    const nodes = [{ id: 't1', isResolved: false, path: 'a.ts', line: 4, comments }];
    const reviewThreads = { pageInfo: { hasNextPage: false, endCursor: null }, nodes };
    const { github, fake } = await connectWithAnswers({
      'POST graphql': { data: { repository: { pullRequest: { reviewThreads } } } },
    });

    const output = await runCommand(github, ['threads', 'resolve', '801', '11']);

    expect(output).toBe('Marked as resolved: 11');
    expect(listChanges(fake).at(-1)?.body).toEqual({
      query: expect.stringContaining(' resolveReviewThread') as string,
      variables: { thread: 't1' },
    });
  });

  it('replies in the thread of a line comment', async () => {
    const { github, fake } = await connectWithAnswers({
      'pulls/comments/12': { id: 12, in_reply_to_id: 11 },
    });
    const path = await writeBodyFile('Renamed.');

    await runCommand(github, ['threads', 'reply', '801', '12', '--body-file', path]);

    expect(listChanges(fake)).toEqual([
      {
        method: 'POST',
        path: 'pulls/801/comments/11/replies',
        body: { body: 'Renamed.\n\n<!-- run-my-day-harness -->' },
      },
    ]);
  });
});
