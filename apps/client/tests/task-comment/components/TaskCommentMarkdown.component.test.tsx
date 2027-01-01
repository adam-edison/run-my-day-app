import { userEvent } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { TaskCommentApiFake } from '../../_fakes/task-comment/task-comment-api.fake';
import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openTasks } from '../../_fixtures/task/task-routes';

const task = {
  id: 'a',
  createdAt: '2026-12-10T10:00:00.000Z',
  lastCompletedAt: null,
  completionCount: 0,
  status: 'ready' as const,
  priority: 'none' as const,
  notes: '',
  due: null,
  repeat: null,
  title: 'Fix sink',
  groups: [],
  steps: [
    {
      id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
      title: 'Fix sink',
      estimateSeconds: 300,
      loopCount: 1,
      waitForDone: false,
      groupId: null,
      status: 'ready' as const,
      timeSpentSeconds: null,
      finishedRounds: 0,
      finishedLoops: 0,
    },
  ],
};

describe('task comments in Markdown', () => {
  it('shows a comment written in Markdown as formatted text, and its Markdown when it is pressed', async () => {
    const markdown = [
      '## Parts',
      '',
      '- Washer',
      '- [Sink manual](https://example.com/sink)',
      '',
      '```',
      'WX-12',
      '```',
    ].join('\n');
    const taskCommentApi = new TaskCommentApiFake([
      {
        id: '11111111-1111-4111-8111-111111111111',
        createdAt: '2026-12-03T15:00:00.000Z',
        text: markdown,
      },
    ]);
    const taskApi = new TaskApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi, taskCommentApi }), '/tasks/a/notes');
    const user = userEvent.setup();
    await screen.findByRole('button', { name: 'Parts' });

    expect(screen.getAllByText('•', { includeHiddenElements: true })).toHaveLength(2);
    expect(screen.getByText('Washer')).toBeOnTheScreen();
    expect(screen.getByRole('link', { name: 'Sink manual' })).toHaveProp(
      'href',
      'https://example.com/sink'
    );
    expect(screen.getByText('WX-12')).toBeOnTheScreen();
    expect(screen.queryByText(/##|```/)).toBeNull();

    await user.press(screen.getByRole('region', { name: 'Comment of Dec 3' }));

    expect(screen.getByLabelText('Comment of Dec 3')).toHaveProp('value', markdown);
  });

  it('shows a comment with a single line break on two lines', async () => {
    const taskCommentApi = new TaskCommentApiFake([
      {
        id: '11111111-1111-4111-8111-111111111111',
        createdAt: '2026-12-03T15:00:00.000Z',
        text: 'Bought the washer.\nIt was the wrong size.',
      },
    ]);
    const taskApi = new TaskApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi, taskCommentApi }), '/tasks/a/notes');

    expect(
      await screen.findByText('Bought the washer.\nIt was the wrong size.', {
        normalizer: text => text,
      })
    ).toBeOnTheScreen();
  });
});
