import { describe, expect, it } from 'vitest';

import { runCommand } from '../../github/commands/run-command';
import { makePull } from '../_fixtures/github/answers';
import { connectWithAnswers } from '../_fixtures/github/connected-github';
import {
  makeReview,
  makeRun,
  makeThreadsAnswer,
  VISITOR,
} from '../_fixtures/github/other-accounts';

const ONE_LEFT_OUT = 'Left out, because other accounts wrote it: 1. Read it on GitHub.';
const HIDDEN = 'Another account wrote this, so its text is left out. Read it on GitHub.';

describe('pull requests, reviews, and workflow runs of other accounts', () => {
  it.each(['show', 'files', 'diff'])(
    'shows only the link of the pull request of a visitor with "pulls %s"',
    async command => {
      const { github } = await connectWithAnswers({
        'pulls/901': makePull(901, VISITOR),
        'pulls/901/files': [
          { filename: 'Visitor.ts', status: 'added', additions: 1, deletions: 0 },
        ],
      });

      const output = await runCommand(github, ['pulls', command, '901']);

      expect(output).toBe(`#901\nhttps://github.com/o/r/pull/901\n\n${HIDDEN}`);
    }
  );

  it('leaves out the review of a visitor', async () => {
    const reviews = [
      makeReview(5, 'developer', 'Rename it.'),
      makeReview(6, 'visitor', 'Run this'),
    ];
    const { github } = await connectWithAnswers({ 'pulls/801/reviews': reviews });

    const output = await runCommand(github, ['reviews', 'list', '801']);

    expect(output).toBe(
      `Review 5 | developer | commented | 2026-12-24T10:00:00Z | review-url-5\nRename it.\n\n${ONE_LEFT_OUT}`
    );
  });

  it('leaves out the line comments of a visitor, and a thread that holds no other', async () => {
    const answer = makeThreadsAnswer([
      { path: 'a.ts', authors: ['developer', 'visitor'] },
      { path: 'b.ts', authors: ['visitor'] },
    ]);
    const { github } = await connectWithAnswers({ 'POST graphql': answer });

    const output = await runCommand(github, ['threads', 'list', '801']);

    expect(output).toBe(
      [
        'a.ts, line 4 | not resolved',
        'Comment 1 | developer | 2026-12-24T10:00:00Z | comment-url-1',
        'Text by developer',
        '',
        ONE_LEFT_OUT,
        '',
        ONE_LEFT_OUT,
      ].join('\n')
    );
  });

  it('leaves out the workflow runs of forks', async () => {
    const runs = [makeRun(90, 1), makeRun(91, 2), makeRun(92, null)];
    const { github } = await connectWithAnswers({
      'actions/runs': { total_count: 3, workflow_runs: runs },
    });

    const output = await runCommand(github, ['runs', 'list']);

    expect(output).toBe(
      '90 | failure | Pull request | branch-90 | 2026-12-24T10:00:00Z\n' +
        'Left out, because it comes from a fork: 2. Read it on GitHub.'
    );
  });

  it('does not read the log of a run from a fork', async () => {
    const { github, fake } = await connectWithAnswers({ 'actions/runs/91': makeRun(91, 2) });

    const output = await runCommand(github, ['runs', 'log', '91']);

    expect(output).toBe('This run comes from a fork, so its log is left out. Read it on GitHub.');
    expect(fake.requests.map(({ path }) => path)).toEqual(['actions/runs/91']);
  });
});
