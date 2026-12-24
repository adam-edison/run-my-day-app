import { describe, expect, it } from 'vitest';

import { runCommand } from '../../github/commands/run-command';
import { makeIssue, Refusal } from '../_fixtures/github/answers';
import { writeBodyFile } from '../_fixtures/github/body-file';
import {
  connectWithAnswers,
  listChanges,
  PROJECT_ITEMS_PATH,
} from '../_fixtures/github/connected-github';
import { makeBuildOrder } from '../_fixtures/harness/project-items';

describe('the commands for a new ticket', () => {
  describe('when an approved ticket is filed', () => {
    it('creates it, sets it to Todo, and moves it to its place', async () => {
      const { github, fake } = await connectWithAnswers({
        [PROJECT_ITEMS_PATH]: makeBuildOrder({ 267: 'Show tasks' }),
        labels: [{ name: 'area: music' }],
        milestones: [{ number: 6, title: '5. Alpha 1', open_issues: 2 }],
        'POST issues': makeIssue(801, { title: 'Play music' }),
        [`POST ${PROJECT_ITEMS_PATH}`]: { id: 9801, node_id: 'item-node-801' },
      });
      const path = await writeBodyFile('## Description\n\nPlay it.\n');
      const text = ['--title', 'Play music', '--body-file', path, '--milestone', '5. Alpha 1'];
      const fileArgs = ['tickets', 'file', ...text, '--label', 'area: music', '--after', '267'];

      const output = await runCommand(github, fileArgs);

      expect(output).toBe('Filed after #267: #801 https://github.com/o/r/issues/801');
      expect(listChanges(fake)).toEqual([
        {
          method: 'POST',
          path: 'issues',
          body: {
            title: 'Play music',
            body: '## Description\n\nPlay it.',
            milestone: 6,
            labels: ['area: music'],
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
  });

  it.each([
    {
      wrong: 'milestone',
      milestone: 'Alpha 9',
      label: 'area: music',
      after: '267',
      problem: '"Alpha 9" is not an open milestone. Use one of these: 5. Alpha 1',
    },
    {
      wrong: 'label',
      milestone: '5. Alpha 1',
      label: 'area: art',
      after: '267',
      problem: 'GitHub has no label named "area: art"',
    },
    {
      wrong: 'place',
      milestone: '5. Alpha 1',
      label: 'area: music',
      after: '999',
      problem: '#999 is not in the build order',
    },
  ])('files nothing when the $wrong is unknown', async ({ milestone, label, after, problem }) => {
    const { github, fake } = await connectWithAnswers({
      [PROJECT_ITEMS_PATH]: makeBuildOrder({ 267: 'Show tasks' }),
      labels: [{ name: 'area: music' }],
      milestones: [{ number: 6, title: '5. Alpha 1', open_issues: 2 }],
    });
    const path = await writeBodyFile('Text');
    const text = ['--title', 'Play music', '--body-file', path];
    const place = ['--milestone', milestone, '--label', label, '--after', after];

    const filing = runCommand(github, ['tickets', 'file', ...text, ...place]);

    await expect(filing).rejects.toThrow(problem);
    expect(listChanges(fake)).toEqual([]);
  });

  describe('when a filed ticket cannot be moved to its place', () => {
    it('gives its address and names the failed step', async () => {
      const { github } = await connectWithAnswers({
        [PROJECT_ITEMS_PATH]: makeBuildOrder({ 267: 'Show tasks' }),
        labels: [{ name: 'area: music' }],
        milestones: [{ number: 6, title: '5. Alpha 1', open_issues: 2 }],
        'POST issues': makeIssue(801),
        [`POST ${PROJECT_ITEMS_PATH}`]: { id: 9801, node_id: 'item-node-801' },
        'POST graphql': new Refusal(403, 'No access'),
      });
      const path = await writeBodyFile('Text');
      const text = ['--title', 'Play music', '--body-file', path, '--milestone', '5. Alpha 1'];
      const fileArgs = ['tickets', 'file', ...text, '--label', 'area: music', '--after', '267'];

      const filing = runCommand(github, fileArgs);

      await expect(filing).rejects.toThrow(
        '#801 is filed at https://github.com/o/r/issues/801 as Todo, ' +
          'but it is not in its place after #267. GitHub refused the request: No access'
      );
    });
  });

  describe('when a ticket is created outside the build order', () => {
    it('sends no request about the build order', async () => {
      const { github, fake } = await connectWithAnswers({ 'POST issues': makeIssue(801) });
      const path = await writeBodyFile('Text');
      const createArgs = ['tickets', 'create', '--title', 'Play music', '--body-file', path];

      const output = await runCommand(github, createArgs);

      expect(output).toBe('Created #801: https://github.com/o/r/issues/801');
      expect(listChanges(fake)).toEqual([
        { method: 'POST', path: 'issues', body: { title: 'Play music', body: 'Text', labels: [] } },
      ]);
    });
  });
});
