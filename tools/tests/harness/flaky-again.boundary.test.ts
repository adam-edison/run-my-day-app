import { describe, expect, it } from 'vitest';

import { writeTicketBody } from '../../harness/flaky-tests.domain';
import { fileFlakyTests } from '../../harness/flaky-tickets';
import { makeComment, makeIssue, Refusal } from '../_fixtures/github/answers';
import {
  answerRun,
  createHarnessWithTickets,
  listComments,
  listFiledTickets,
  makeFlakyNotes,
} from '../_fixtures/harness/flaky-runs';
import { answerGitHub } from '../_fixtures/harness/harness';

const ADDS_TASK = 'e2e/tasks.e2e.test.ts:12:3 › adds a task';
const ADDS_TASK_LATER_LINE = 'e2e/tasks.e2e.test.ts:90:3 › adds a task';
const RUN_500 = 'https://github.com/o/r/actions/runs/500';
const RUN_501 = 'https://github.com/o/r/actions/runs/501';
const FIRST_FLAKE = {
  file: 'e2e/tasks.e2e.test.ts',
  name: 'adds a task',
  error: 'Error: too slow',
};
const TIMEOUT_MILLISECONDS = 15_000;

describe('a browser test that is flaky again', { timeout: TIMEOUT_MILLISECONDS }, () => {
  describe('when its ticket is open', () => {
    it('adds a comment to the ticket, also after the test moved to another line', async () => {
      const harness = await createHarnessWithTickets({ 38: 'Scan folders' });
      const ticket = makeIssue(700, { body: writeTicketBody(FIRST_FLAKE, RUN_500) });
      answerGitHub(harness, { issues: [ticket] });
      answerRun(harness, 501, { notes: makeFlakyNotes(ADDS_TASK_LATER_LINE) });

      const lines = await fileFlakyTests(harness);

      const [comment] = listComments(harness);
      expect(lines).toEqual([`#700 got a comment about the flaky run ${RUN_501}`]);
      expect(comment?.path).toBe('issues/700/comments');
      expect(comment?.body).toContain(`(${RUN_501})`);
      expect(comment?.body).toContain('Error: no task');
      expect(listFiledTickets(harness)).toEqual([]);
    });
  });

  describe('when GitHub does not list its ticket yet', () => {
    it('adds a comment to the ticket that the harness filed', async () => {
      const harness = await createHarnessWithTickets({ 38: 'Scan folders' });
      answerRun(harness, 500, { notes: makeFlakyNotes(ADDS_TASK) });
      await fileFlakyTests(harness);
      answerGitHub(harness, { issues: [] });
      answerRun(harness, 501, { notes: makeFlakyNotes(ADDS_TASK) });

      const lines = await fileFlakyTests(harness);

      expect(lines).toEqual([`#801 got a comment about the flaky run ${RUN_501}`]);
      expect(listFiledTickets(harness)).toHaveLength(1);
    });
  });

  describe('when its ticket was deleted', () => {
    it('files a new ticket', async () => {
      const harness = await createHarnessWithTickets({ 38: 'Scan folders' });
      answerRun(harness, 500, { notes: makeFlakyNotes(ADDS_TASK) });
      await fileFlakyTests(harness);
      answerGitHub(harness, {
        'issues/801': new Refusal(410, 'This issue was deleted'),
        'POST issues': makeIssue(802),
      });
      answerRun(harness, 501, { notes: makeFlakyNotes(ADDS_TASK) });

      const lines = await fileFlakyTests(harness);

      expect(lines).toEqual([`#802 is filed for the flaky run ${RUN_501}`]);
    });
  });

  describe('when its ticket is closed', () => {
    it('files a new ticket', async () => {
      const harness = await createHarnessWithTickets({ 38: 'Scan folders' });
      const body = writeTicketBody(FIRST_FLAKE, RUN_500);
      answerGitHub(harness, { issues: [makeIssue(700, { body, state: 'closed' })] });
      answerRun(harness, 501, { notes: makeFlakyNotes(ADDS_TASK) });

      const lines = await fileFlakyTests(harness);

      expect(lines).toEqual([`#801 is filed for the flaky run ${RUN_501}`]);
      expect(listComments(harness)).toEqual([]);
    });
  });

  describe('when its ticket already has a comment about the run', () => {
    it('adds no second comment', async () => {
      const harness = await createHarnessWithTickets({ 38: 'Scan folders' });
      const text = `The test was flaky again in [a run on \`main\`](${RUN_501}).`;
      answerGitHub(harness, {
        issues: [makeIssue(700, { body: writeTicketBody(FIRST_FLAKE, RUN_500) })],
        'issues/700/comments': [makeComment(4, text)],
      });
      answerRun(harness, 501, { notes: makeFlakyNotes(ADDS_TASK) });

      const lines = await fileFlakyTests(harness);

      expect(lines).toEqual([`#700 already names the flaky run ${RUN_501}`]);
      expect(listComments(harness)).toEqual([]);
    });
  });
});
