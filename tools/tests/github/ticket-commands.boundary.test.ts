import { describe, expect, it } from 'vitest';

import { runCommand } from '../../github/commands/run-command';
import { makeComment, makeIssue } from '../_fixtures/github/answers';
import {
  connectWithAnswers,
  listChanges,
  PROJECT_ITEMS_PATH,
} from '../_fixtures/github/connected-github';
import { makeProjectItem } from '../_fixtures/harness/project-items';

const PROJECT_ITEMS = [
  makeProjectItem({
    number: 267,
    title: 'Show tasks',
    status: 'In Progress',
    milestone: '3. Alpha 0',
    labels: ['area: tasks list'],
  }),
  makeProjectItem({
    number: 38,
    title: 'Scan folders',
    status: 'Todo',
    milestone: '5. Alpha 1',
    labels: ['area: music', 'bug'],
  }),
];

describe('the ticket commands', () => {
  describe('when a later milestone comes first in the project', () => {
    it('still lists the earlier milestone first', async () => {
      const items = [...PROJECT_ITEMS].reverse();
      const { github } = await connectWithAnswers({ [PROJECT_ITEMS_PATH]: items });

      const list = await runCommand(github, ['tickets', 'list']);
      const next = await runCommand(github, ['build-order', 'next']);

      expect(list).toBe(
        '#267 | In Progress | 3. Alpha 0 | Show tasks | area: tasks list\n' +
          '#38 | Todo | 5. Alpha 1 | Scan folders | area: music, bug'
      );
      expect(next).toBe(list);
    });
  });

  it.each([
    {
      options: [],
      lines: [
        '#267 | In Progress | 3. Alpha 0 | Show tasks | area: tasks list',
        '#38 | Todo | 5. Alpha 1 | Scan folders | area: music, bug',
      ],
    },
    {
      options: ['--status', 'todo'],
      lines: ['#38 | Todo | 5. Alpha 1 | Scan folders | area: music, bug'],
    },
    {
      options: ['--milestone', '3. Alpha 0'],
      lines: ['#267 | In Progress | 3. Alpha 0 | Show tasks | area: tasks list'],
    },
    {
      options: ['--label', 'area: music', '--label', 'bug'],
      lines: ['#38 | Todo | 5. Alpha 1 | Scan folders | area: music, bug'],
    },
    { options: ['--state', 'closed'], lines: [''] },
  ])('lists the tickets in build order with $options', async ({ options, lines }) => {
    const { github } = await connectWithAnswers({ [PROJECT_ITEMS_PATH]: PROJECT_ITEMS });

    const output = await runCommand(github, ['tickets', 'list', ...options]);

    expect(output).toBe(lines.join('\n'));
  });

  describe('when the output is JSON', () => {
    it('prints the same facts', async () => {
      const { github } = await connectWithAnswers({ [PROJECT_ITEMS_PATH]: PROJECT_ITEMS });
      const listArgs = ['tickets', 'list', '--status', 'Todo', '--json'];

      const output = await runCommand(github, listArgs);

      expect(JSON.parse(output)).toEqual([
        {
          number: 38,
          title: 'Scan folders',
          isOpen: true,
          status: 'Todo',
          milestone: '5. Alpha 1',
          labels: ['area: music', 'bug'],
        },
      ]);
    });
  });

  describe('when a text is searched', () => {
    it('asks for the tickets of this repository that hold it', async () => {
      const found = { total_count: 1, items: [makeIssue(38, { title: 'Scan folders' })] };
      const { github, fake } = await connectWithAnswers({ 'search/issues': found });

      const output = await runCommand(github, ['tickets', 'search', 'scan', 'folders']);

      expect(output).toBe('#38 | Open | No milestone | Scan folders');
      expect(fake.requests[0]?.query.q).toBe('scan folders repo:o/r is:issue');
    });
  });

  describe('when several tickets are shown with their comments', () => {
    it('shows the text and the comments of each', async () => {
      const comments = [makeComment(7, 'A comment.\n\n<!-- run-my-day-harness -->')];
      const { github } = await connectWithAnswers({ 'issues/38/comments': comments });

      const output = await runCommand(github, ['tickets', 'show', '#38', '39', '--comments']);

      expect(output).toBe(
        [
          '#38 | Open | No milestone | Ticket 38',
          'https://github.com/o/r/issues/38',
          '',
          'Text of 38',
          '',
          'Comment 7 | developer | 2026-12-24T10:00:00Z | ' +
            'https://github.com/o/r/issues/38#issuecomment-7',
          'A comment.',
          '',
          '#39 | Open | No milestone | Ticket 39',
          'https://github.com/o/r/issues/39',
          '',
          'Text of 39',
        ].join('\n')
      );
    });
  });

  describe('when a ticket is changed', () => {
    it('sends only the given changes, and keeps the other labels', async () => {
      const { github, fake } = await connectWithAnswers({
        'issues/38': makeIssue(38, { labels: [{ name: 'bug' }, { name: 'area: music' }] }),
        labels: [{ name: 'area: layout' }],
        milestones: [{ number: 6, title: '5. Alpha 1', open_issues: 2 }],
      });
      const changes = ['--milestone', '5. Alpha 1', '--add-label', 'area: layout'];
      const editArgs = ['tickets', 'edit', '38', ...changes, '--remove-label', 'bug'];

      const output = await runCommand(github, editArgs);

      expect(output).toBe('Changed #38: https://github.com/o/r/issues/38');
      expect(listChanges(fake)).toEqual([
        {
          method: 'PATCH',
          path: 'issues/38',
          body: { milestone: 6, labels: ['area: music', 'area: layout'] },
        },
      ]);
    });

    it('removes the milestone when it is "none"', async () => {
      const { github, fake } = await connectWithAnswers({});

      await runCommand(github, ['tickets', 'edit', '38', '--milestone', 'none']);

      expect(listChanges(fake)).toEqual([
        { method: 'PATCH', path: 'issues/38', body: { milestone: null } },
      ]);
    });
  });

  it.each([
    {
      commandArgs: ['close', '38'],
      body: { state: 'closed', state_reason: 'completed' },
      output: 'Closed #38: https://github.com/o/r/issues/38',
    },
    {
      commandArgs: ['close', '38', '--reason', 'not_planned'],
      body: { state: 'closed', state_reason: 'not_planned' },
      output: 'Closed #38: https://github.com/o/r/issues/38',
    },
    {
      commandArgs: ['reopen', '38'],
      body: { state: 'open' },
      output: 'Opened #38 again: https://github.com/o/r/issues/38',
    },
  ])('changes the state with $commandArgs', async ({ commandArgs, body, output }) => {
    const { github, fake } = await connectWithAnswers({});

    const printed = await runCommand(github, ['tickets', ...commandArgs]);

    expect(printed).toBe(output);
    expect(listChanges(fake)).toEqual([{ method: 'PATCH', path: 'issues/38', body }]);
  });

  it.each([
    { commandArgs: ['tickets', 'show'], problem: 'Give the number of the ticket' },
    { commandArgs: ['tickets', 'show', 'abc'], problem: 'Give the number of the ticket' },
    {
      commandArgs: ['tickets', 'list', '--state', 'done'],
      problem: '--state takes one of these: open, closed, all',
    },
    { commandArgs: ['tickets', 'list', '--colour', 'red'], problem: 'Usage: tickets list' },
    { commandArgs: ['tickets', 'delete', '38'], problem: 'There is no command "tickets delete"' },
    { commandArgs: ['comments', 'add', '38'], problem: 'Give the text with --body-file <file>' },
    {
      commandArgs: ['comments', 'add', '38', '--body-file', '/missing/body.md'],
      problem: 'Cannot read the file /missing/body.md',
    },
  ])('explains the mistake in $commandArgs', async ({ commandArgs, problem }) => {
    const { github, fake } = await connectWithAnswers({});

    await expect(runCommand(github, commandArgs)).rejects.toThrow(problem);
    expect(fake.requests).toEqual([]);
  });
});
