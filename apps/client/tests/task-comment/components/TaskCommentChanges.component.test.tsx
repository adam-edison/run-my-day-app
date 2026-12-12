import { userEvent } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { TaskCommentApiFake } from '../../_fakes/task-comment/task-comment-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openTasks } from '../../_fixtures/task/task-routes';

describe('editing and deleting task comments', () => {
  it('edits a comment in its form and shows the new text', async () => {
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
      { id: 'c1', createdAt: '2026-12-08T12:00:00.000Z', text: 'Plumber comes Friday' },
    ]);
    await openTasks(createAppClientsFake({ taskApi, taskCommentApi }), '/tasks/a');
    const user = userEvent.setup();

    await user.press(
      await screen.findByRole('button', { name: 'Edit comment “Plumber comes Friday”' })
    );
    const field = screen.getByLabelText('Edit comment');
    expect(field).toHaveDisplayValue('Plumber comes Friday');
    await user.clear(field);
    await user.type(field, 'Plumber comes Monday');
    await user.press(screen.getByRole('button', { name: 'Save comment' }));

    expect(await screen.findByText('Plumber comes Monday')).toBeOnTheScreen();
    expect(screen.queryByLabelText('Edit comment')).toBeNull();
    expect(taskCommentApi.editedRequests).toEqual([
      { taskId: 'a', id: 'c1', text: 'Plumber comes Monday' },
    ]);
  });

  it('keeps the comment text when an edit is canceled', async () => {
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
      { id: 'c1', createdAt: '2026-12-08T12:00:00.000Z', text: 'Plumber comes Friday' },
    ]);
    await openTasks(createAppClientsFake({ taskApi, taskCommentApi }), '/tasks/a');
    const user = userEvent.setup();

    await user.press(
      await screen.findByRole('button', { name: 'Edit comment “Plumber comes Friday”' })
    );
    await user.clear(screen.getByLabelText('Edit comment'));
    await user.type(screen.getByLabelText('Edit comment'), 'Plumber comes Monday');
    await user.press(screen.getByRole('button', { name: 'Cancel' }));

    expect(screen.getByText('Plumber comes Friday')).toBeOnTheScreen();
    expect(screen.queryByLabelText('Edit comment')).toBeNull();
    expect(taskCommentApi.editedRequests).toEqual([]);
  });

  it('keeps the comment on Cancel and deletes it only when confirmed', async () => {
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
      { id: 'c2', createdAt: '2026-12-10T12:00:00.000Z', text: 'Wrong number' },
      { id: 'c1', createdAt: '2026-12-08T12:00:00.000Z', text: 'Called the plumber' },
    ]);
    await openTasks(createAppClientsFake({ taskApi, taskCommentApi }), '/tasks/a');
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: 'Delete comment “Wrong number”' }));

    expect(screen.getByText('Delete this comment?')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Cancel' }));

    expect(screen.queryByText('Delete this comment?')).toBeNull();
    expect(screen.getByText('Wrong number')).toBeOnTheScreen();
    expect(taskCommentApi.deletedRequests).toEqual([]);

    await user.press(screen.getByRole('button', { name: 'Delete comment “Wrong number”' }));
    await user.press(screen.getByRole('button', { name: 'Delete' }));

    expect(await screen.findByText('Called the plumber')).toBeOnTheScreen();
    expect(screen.queryByText('Wrong number')).toBeNull();
    expect(screen.queryByText('Delete this comment?')).toBeNull();
    expect(taskCommentApi.deletedRequests).toEqual([{ taskId: 'a', id: 'c2' }]);
  });
});
