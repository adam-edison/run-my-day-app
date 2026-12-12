import { userEvent } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { TaskCommentApiFake } from '../../_fakes/task-comment/task-comment-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openTasks } from '../../_fixtures/task/task-routes';

describe('task comments in the task editor', () => {
  it('shows the comments in the order the server sends, each with its date', async () => {
    const taskApi = new TaskApiFake([
      {
        id: 'a',
        createdAt: '2026-12-01T10:00:00.000Z',
        priority: 'none',
        status: 'ready',
        title: 'Fix sink',
        steps: [
          {
            id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
            title: 'Fix sink',
            estimateSeconds: 300,
            loopCount: 1,
            status: 'ready',
            timeSpentSeconds: null,
            groupId: null,
          },
        ],
        groups: [],
      },
    ]);
    const taskCommentApi = new TaskCommentApiFake([
      { id: 'c2', createdAt: '2026-12-10T12:00:00.000Z', text: 'Plumber comes Friday' },
      { id: 'c1', createdAt: '2026-12-08T12:00:00.000Z', text: 'Called the plumber' },
    ]);
    await openTasks(createAppClientsFake({ taskApi, taskCommentApi }), '/tasks/a');

    expect(await screen.findByLabelText('Comments')).toHaveTextContent(
      'Dec 10, 2026Plumber comes FridayDec 8, 2026Called the plumber'
    );
  });

  it('shows that the task has no comments yet', async () => {
    const taskApi = new TaskApiFake([
      {
        id: 'a',
        createdAt: '2026-12-01T10:00:00.000Z',
        priority: 'none',
        status: 'ready',
        title: 'Fix sink',
        steps: [
          {
            id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
            title: 'Fix sink',
            estimateSeconds: 300,
            loopCount: 1,
            status: 'ready',
            timeSpentSeconds: null,
            groupId: null,
          },
        ],
        groups: [],
      },
    ]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');

    expect(await screen.findByText('No comments yet.')).toBeOnTheScreen();
    expect(screen.queryByLabelText('Comments')).toBeNull();
  });

  it('adds a comment above the older one and clears the field', async () => {
    const taskApi = new TaskApiFake([
      {
        id: 'a',
        createdAt: '2026-12-01T10:00:00.000Z',
        priority: 'none',
        status: 'ready',
        title: 'Fix sink',
        steps: [
          {
            id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
            title: 'Fix sink',
            estimateSeconds: 300,
            loopCount: 1,
            status: 'ready',
            timeSpentSeconds: null,
            groupId: null,
          },
        ],
        groups: [],
      },
    ]);
    const taskCommentApi = new TaskCommentApiFake([
      { id: 'c1', createdAt: '2026-12-08T12:00:00.000Z', text: 'Called the plumber' },
    ]);
    await openTasks(createAppClientsFake({ taskApi, taskCommentApi }), '/tasks/a');
    const user = userEvent.setup();

    const field = await screen.findByLabelText('New comment');
    await user.type(field, '  Plumber comes Friday ');
    await user.press(screen.getByRole('button', { name: 'Add comment' }));

    expect(await screen.findByText('Plumber comes Friday')).toBeOnTheScreen();
    expect(screen.getByLabelText('Comments')).toHaveTextContent(
      'Dec 11, 2026Plumber comes FridayDec 8, 2026Called the plumber'
    );
    expect(screen.getByLabelText('New comment')).toHaveDisplayValue('');
    expect(taskCommentApi.addedRequests).toEqual([{ taskId: 'a', text: 'Plumber comes Friday' }]);
  });

  it('refuses a blank comment with a field message and sends nothing', async () => {
    const taskApi = new TaskApiFake([
      {
        id: 'a',
        createdAt: '2026-12-01T10:00:00.000Z',
        priority: 'none',
        status: 'ready',
        title: 'Fix sink',
        steps: [
          {
            id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
            title: 'Fix sink',
            estimateSeconds: 300,
            loopCount: 1,
            status: 'ready',
            timeSpentSeconds: null,
            groupId: null,
          },
        ],
        groups: [],
      },
    ]);
    const taskCommentApi = new TaskCommentApiFake();
    await openTasks(createAppClientsFake({ taskApi, taskCommentApi }), '/tasks/a');
    const user = userEvent.setup();

    await user.type(await screen.findByLabelText('New comment'), '   ');
    await user.press(screen.getByRole('button', { name: 'Add comment' }));

    expect(screen.getByRole('alert')).toHaveTextContent('Enter a comment.');
    expect(taskCommentApi.addedRequests).toEqual([]);
  });
});
