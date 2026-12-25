import { describe, expect, it } from 'vitest';

import { runCommand } from '../../github/commands/run-command';
import { makeComment, makePull } from '../_fixtures/github/answers';
import { connectWithAnswers } from '../_fixtures/github/connected-github';
import {
  makeReview,
  makeRun,
  makeThreadsAnswer,
  VISITOR,
} from '../_fixtures/github/other-accounts';

const RULE = 'Only the developer reads them, on GitHub.';
const HIDDEN = 'This text is by another account. Only the developer reads it, on GitHub.';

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

  it.each([
    ['pulls', 'close', '901', '--json'],
    ['pulls', 'edit', '901', '--title', 'New', '--json'],
  ])('leaves the text of the visitor out of the JSON of "%s %s"', async (...commandArgs) => {
    const pull = makePull(901, VISITOR);
    const { github } = await connectWithAnswers({ 'pulls/901': pull, 'PATCH pulls/901': pull });

    const output = await runCommand(github, commandArgs);

    expect(JSON.parse(output)).toEqual({
      number: 901,
      url: 'https://github.com/o/r/pull/901',
    });
  });

  it('leaves out the comment of a visitor below a pull request', async () => {
    const { github } = await connectWithAnswers({
      'issues/801/comments': [makeComment(8, 'Visitor text', 'visitor')],
    });

    const output = await runCommand(github, ['pulls', 'show', '801', '--comments']);

    expect(output).toContain(`Text of 801\n\nComments from other accounts left out: 1. ${RULE}`);
    expect(output).not.toContain('Visitor text');
  });

  it.each(['list', 'wait'])(
    'shows only the results of the checks of a visitor with "checks %s"',
    async command => {
      const { github } = await connectWithAnswers({
        'pulls/901': makePull(901, VISITOR),
        'commits/heads/38-scan-folders/check-runs': {
          total_count: 1,
          check_runs: [{ name: 'Visitor job', conclusion: 'failure', html_url: 'check-url' }],
        },
      });

      const output = await runCommand(github, ['checks', command, '901']);
      const json = await runCommand(github, ['checks', command, '901', '--json']);

      expect(output).toBe(
        'Checks: 0 passed, 1 failed, 0 still running\n' +
          `The names are by another account. ${RULE}`
      );
      expect(JSON.parse(json)).toEqual([{ result: 'failed' }]);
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
      `Review 5 | developer | commented | 2026-12-24T10:00:00Z | review-url-5\nRename it.\n\n` +
        `Reviews from other accounts left out: 1. ${RULE}`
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
        `Comments from other accounts left out: 2. ${RULE}`,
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
        `Workflow runs from forks left out: 2. ${RULE}`
    );
  });

  it('does not read the log of a run from a fork', async () => {
    const { github, fake } = await connectWithAnswers({ 'actions/runs/91': makeRun(91, 2) });

    const output = await runCommand(github, ['runs', 'log', '91']);

    expect(output).toBe('This log is from a fork. Only the developer reads it, on GitHub.');
    expect(fake.requests.map(({ path }) => path)).toEqual(['actions/runs/91']);
  });

  it('says in the JSON that the run comes from a fork', async () => {
    const { github } = await connectWithAnswers({ 'actions/runs/91': makeRun(91, 2) });

    const output = await runCommand(github, ['runs', 'log', '91', '--json']);

    expect(JSON.parse(output)).toEqual({ runId: 91, isFromFork: true });
  });

  it('leaves the line comments of a visitor out of the JSON', async () => {
    const answer = makeThreadsAnswer([
      { path: 'a.ts', authors: ['developer', 'visitor'] },
      { path: 'b.ts', authors: ['visitor'] },
    ]);
    const { github } = await connectWithAnswers({ 'POST graphql': answer });

    const output = await runCommand(github, ['threads', 'list', '801', '--json']);

    expect(JSON.parse(output)).toMatchObject([
      { path: 'a.ts', comments: [{ body: 'Text by developer' }] },
    ]);
    expect(output).not.toMatch(/visitor|b\.ts/);
  });
});
