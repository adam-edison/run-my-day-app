import { describe, expect, it } from 'vitest';

import { runCommand } from '../../github/commands/run-command';
import { makeIssue } from '../_fixtures/github/answers';
import {
  connectWithAnswers,
  listChanges,
  PROJECT_ITEMS_PATH,
} from '../_fixtures/github/connected-github';
import { makeBuildOrder } from '../_fixtures/harness/project-items';

describe('the commands for links between tickets and for the build order', () => {
  it.each([
    {
      commandArgs: ['sub-tickets', 'add', '38', '39'],
      change: { method: 'POST', path: 'issues/38/sub_issues', body: { sub_issue_id: 39000 } },
      output: '#39 is a sub-ticket of #38',
    },
    {
      commandArgs: ['sub-tickets', 'remove', '38', '39'],
      change: { method: 'DELETE', path: 'issues/38/sub_issue', body: { sub_issue_id: 39000 } },
      output: '#39 is no longer a sub-ticket of #38',
    },
    {
      commandArgs: ['blockers', 'add', '38', '39'],
      change: {
        method: 'POST',
        path: 'issues/38/dependencies/blocked_by',
        body: { issue_id: 39000 },
      },
      output: '#39 blocks #38',
    },
    {
      commandArgs: ['blockers', 'remove', '38', '39'],
      change: {
        method: 'DELETE',
        path: 'issues/38/dependencies/blocked_by/39000',
        body: undefined,
      },
      output: '#39 no longer blocks #38',
    },
  ])('changes a link with $commandArgs', async ({ commandArgs, change, output }) => {
    const { github, fake } = await connectWithAnswers({});

    const printed = await runCommand(github, commandArgs);

    expect(printed).toBe(output);
    expect(listChanges(fake)).toEqual([change]);
  });

  it('lists the sub-tickets of a ticket', async () => {
    const { github } = await connectWithAnswers({ 'issues/38/sub_issues': [makeIssue(39)] });

    const output = await runCommand(github, ['sub-tickets', 'list', '38']);

    expect(output).toBe('#39 | Open | No milestone | Ticket 39');
  });

  it('lists the tickets on both sides of a block', async () => {
    const { github } = await connectWithAnswers({
      'issues/38/dependencies/blocked_by': [makeIssue(39, { state: 'closed' })],
      'issues/38/dependencies/blocking': [makeIssue(40)],
    });

    const output = await runCommand(github, ['blockers', 'list', '38']);

    expect(output).toBe(
      'Blocked by #39 | Closed | No milestone | Ticket 39\n' +
        'Blocks #40 | Open | No milestone | Ticket 40'
    );
  });

  describe('when a ticket gets another status', () => {
    it('changes the status of its item', async () => {
      const items = makeBuildOrder({ 38: 'Scan folders' });
      const { github, fake } = await connectWithAnswers({ [PROJECT_ITEMS_PATH]: items });

      const output = await runCommand(github, ['build-order', 'set-status', '38', 'Done']);

      expect(output).toBe('#38 is Done');
      expect(listChanges(fake)).toEqual([
        {
          method: 'PATCH',
          path: `${PROJECT_ITEMS_PATH}/9038`,
          body: { fields: [{ id: 7, value: 'done-option' }] },
        },
      ]);
    });

    it('names the statuses when the wanted one is unknown', async () => {
      const items = makeBuildOrder({ 38: 'Scan folders' });
      const { github, fake } = await connectWithAnswers({ [PROJECT_ITEMS_PATH]: items });

      const setting = runCommand(github, ['build-order', 'set-status', '38', 'Waiting']);

      await expect(setting).rejects.toThrow(
        '"Waiting" is not a status. Use one of these: Todo, In Progress, Done'
      );
      expect(listChanges(fake)).toEqual([]);
    });
  });

  it.each([
    { place: ['--after', '39'], after: 'item-node-39', output: '#38 is after #39' },
    { place: [], after: null, output: '#38 is at the top of the build order' },
  ])('moves a ticket with $place', async ({ place, after, output }) => {
    const items = makeBuildOrder({ 38: 'Scan folders', 39: 'Play music' });
    const { github, fake } = await connectWithAnswers({ [PROJECT_ITEMS_PATH]: items });

    const printed = await runCommand(github, ['build-order', 'move', '38', ...place]);

    expect(printed).toBe(output);
    expect(listChanges(fake)).toEqual([
      {
        method: 'POST',
        path: 'graphql',
        body: {
          query: expect.stringContaining('updateProjectV2ItemPosition') as string,
          variables: { project: 'project-node', item: 'item-node-38', after },
        },
      },
    ]);
  });

  it.each([
    { options: ['--status', 'Doing'], problem: '"Doing" is not a status' },
    { options: ['--after', '999'], problem: '#999 is not in the build order' },
  ])('adds nothing to the build order with $options', async ({ options, problem }) => {
    const { github, fake } = await connectWithAnswers({ [PROJECT_ITEMS_PATH]: [] });

    const adding = runCommand(github, ['build-order', 'add', '38', ...options]);

    await expect(adding).rejects.toThrow(problem);
    expect(listChanges(fake)).toEqual([]);
  });

  it('adds a ticket to the build order as Todo', async () => {
    const { github, fake } = await connectWithAnswers({
      [`POST ${PROJECT_ITEMS_PATH}`]: { id: 9038, node_id: 'item-node-38' },
    });

    const output = await runCommand(github, ['build-order', 'add', '38']);

    expect(output).toBe('#38 is in the build order as Todo');
    expect(listChanges(fake)).toEqual([
      { method: 'POST', path: PROJECT_ITEMS_PATH, body: { type: 'Issue', id: 38000 } },
      {
        method: 'PATCH',
        path: `${PROJECT_ITEMS_PATH}/9038`,
        body: { fields: [{ id: 7, value: 'todo-option' }] },
      },
    ]);
  });
});
