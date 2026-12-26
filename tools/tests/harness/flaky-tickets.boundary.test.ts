import { describe, expect, it } from 'vitest';

import { fileFlakyTests } from '../../harness/flaky-tickets';
import { startHarness } from '../../harness/start-harness';
import { checkStreamsForLog } from '../../harness/stream-check-log';
import { InTurn, makeIssue, Refusal } from '../_fixtures/github/answers';
import { listChanges, PROJECT_ITEMS_PATH } from '../_fixtures/github/connected-github';
import {
  answerRun,
  createHarnessWithTickets,
  listFiledTickets,
  makeFlakyNotes,
} from '../_fixtures/harness/flaky-runs';
import {
  answerGitHub,
  changeBuildOrder,
  changeFakeSession,
  findFakeGitHub,
  removeFakeSession,
} from '../_fixtures/harness/harness';

const ADDS_TASK = 'e2e/tasks.e2e.test.ts:12:3 › adds a task';
const REMOVES_TASK = 'e2e/tasks.e2e.test.ts:30:3 › removes a task';
const RUN_500 = 'https://github.com/o/r/actions/runs/500';
const TIMEOUT_MILLISECONDS = 15_000;

describe('filing a ticket for flaky browser tests', { timeout: TIMEOUT_MILLISECONDS }, () => {
  describe('when a finished run on main has a flaky test', () => {
    it('files a ticket at the end of the earliest milestone with open tickets', async () => {
      const harness = await createHarnessWithTickets({ 38: 'Scan folders', 267: 'Show tasks' });
      answerRun(harness, 500, { notes: makeFlakyNotes(ADDS_TASK) });

      const lines = await fileFlakyTests(harness);

      const [ticket] = listFiledTickets(harness);
      expect(lines).toEqual([`#801 is filed for the flaky run ${RUN_500}`]);
      expect(ticket?.body).toContain('"adds a task" in `e2e/tasks.e2e.test.ts` is flaky.');
      expect(ticket?.body).toContain('~~~~text\nError: no task\n~~~~');
      expect(ticket?.body).toContain(`(${RUN_500})`);
      expect(listChanges(findFakeGitHub(harness))).toEqual([
        {
          method: 'POST',
          path: 'issues',
          body: {
            title: 'Fix the flaky browser test "adds a task"',
            body: ticket?.body,
            milestone: 3,
            labels: ['area: tests'],
          },
        },
        { method: 'POST', path: PROJECT_ITEMS_PATH, body: { type: 'Issue', id: 801000 } },
        {
          method: 'PATCH',
          path: `${PROJECT_ITEMS_PATH}/9801`,
          body: { fields: [{ id: 7, value: 'todo-option' }] },
        },
        {
          method: 'POST',
          path: 'graphql',
          body: {
            query: expect.stringContaining('updateProjectV2ItemPosition') as string,
            variables: { project: 'project-node', item: 'item-node-801', after: 'item-node-267' },
          },
        },
      ]);
    });

    it('asks only for finished runs that GitHub started on its schedule', async () => {
      const harness = await createHarnessWithTickets({ 38: 'Scan folders' });
      answerRun(harness, 500, { notes: makeFlakyNotes(ADDS_TASK) });

      await fileFlakyTests(harness);

      const { requests } = findFakeGitHub(harness);
      const runsRequest = requests.find(({ path }) => path.endsWith('/runs'));
      expect(runsRequest?.query).toMatchObject({ event: 'schedule', status: 'completed' });
    });

    it('files nothing more when the same run is checked again', async () => {
      const harness = await createHarnessWithTickets({ 38: 'Scan folders' });
      answerRun(harness, 500, { notes: makeFlakyNotes(ADDS_TASK) });
      await fileFlakyTests(harness);

      const lines = await fileFlakyTests(harness);

      expect(lines).toEqual([]);
      expect(listFiledTickets(harness)).toHaveLength(1);
    });
  });

  describe('when a run has two flaky tests', () => {
    it('files a ticket for each one', async () => {
      const harness = await createHarnessWithTickets({ 38: 'Scan folders' });
      answerRun(harness, 500, { notes: makeFlakyNotes(ADDS_TASK, REMOVES_TASK) });
      answerGitHub(harness, { 'POST issues': new InTurn(makeIssue(801), makeIssue(802)) });

      await fileFlakyTests(harness);

      expect(listFiledTickets(harness).map(({ title }) => title)).toEqual([
        'Fix the flaky browser test "adds a task"',
        'Fix the flaky browser test "removes a task"',
      ]);
    });
  });

  describe('when a run tested only develop', () => {
    it('files nothing', async () => {
      const harness = await createHarnessWithTickets({ 38: 'Scan folders' });
      const job = 'Browser tests on develop';
      answerRun(harness, 500, { notes: makeFlakyNotes(ADDS_TASK), job });

      expect(await fileFlakyTests(harness)).toEqual([]);
      expect(listFiledTickets(harness)).toEqual([]);
    });
  });

  describe('when a new ticket cannot join the build order', () => {
    it('gives the reason, and tries the run again at the next check', async () => {
      const harness = await createHarnessWithTickets({ 38: 'Scan folders' });
      answerRun(harness, 500, { notes: makeFlakyNotes(ADDS_TASK) });
      answerGitHub(harness, { [`POST ${PROJECT_ITEMS_PATH}`]: new Refusal(403, 'No access') });

      const failedLines = await fileFlakyTests(harness);
      const [ticket] = listFiledTickets(harness);
      answerGitHub(harness, {
        'issues/801': makeIssue(801, { body: ticket?.body }),
        [`POST ${PROJECT_ITEMS_PATH}`]: { id: 9801, node_id: 'item-node-801' },
      });
      const lines = await fileFlakyTests(harness);

      const changes = listChanges(findFakeGitHub(harness));
      expect(failedLines).toEqual([
        'Not every flaky browser test was filed. #801 is filed at ' +
          'https://github.com/o/r/issues/801, but it is not in the build order. ' +
          'GitHub refused the request: No access',
      ]);
      expect(lines).toEqual([`#801 already names the flaky run ${RUN_500}`]);
      expect(listFiledTickets(harness)).toHaveLength(1);
      expect(changes.map(({ method, path }) => `${method} ${path}`)).toEqual([
        'POST issues',
        `POST ${PROJECT_ITEMS_PATH}`,
        `POST ${PROJECT_ITEMS_PATH}`,
        `PATCH ${PROJECT_ITEMS_PATH}/9801`,
        'POST graphql',
      ]);
    });
  });

  describe('when a new ticket cannot move to its place', () => {
    it('moves the same ticket at the next check', async () => {
      const harness = await createHarnessWithTickets({ 38: 'Scan folders' });
      answerRun(harness, 500, { notes: makeFlakyNotes(ADDS_TASK) });
      answerGitHub(harness, { 'POST graphql': new Refusal(403, 'No access') });

      await fileFlakyTests(harness);
      const [ticket] = listFiledTickets(harness);
      changeBuildOrder(harness, { 801: 'Fix the test', 38: 'Scan folders' });
      answerGitHub(harness, {
        'issues/801': makeIssue(801, { body: ticket?.body }),
        'POST graphql': { data: {} },
      });
      await fileFlakyTests(harness);

      expect(listFiledTickets(harness)).toHaveLength(1);
      expect(listChanges(findFakeGitHub(harness)).at(-1)?.body).toMatchObject({
        variables: { project: 'project-node', item: 'item-node-801', after: 'item-node-38' },
      });
    });
  });

  describe('when GitHub refuses the list of runs', () => {
    it('writes the reason to the log, and still checks the streams', async () => {
      const harness = await createHarnessWithTickets({ 38: 'Scan folders' });
      await startHarness(harness);
      await changeFakeSession(harness, '#38 Scan folders', { state: 'done', startedAt: 0 });
      await removeFakeSession(harness, '#38 Scan folders');
      const refusal = new Refusal(403, 'No access');
      answerGitHub(harness, { 'actions/workflows/browser-tests.yaml/runs': refusal });

      const log = await checkStreamsForLog(harness);

      expect(log).toContain('Stream 1: woken, because its session was not running\n');
      expect(log).toContain('Not every flaky browser test was filed. ');
      expect(log).toContain('No access');
    });
  });
});
