import { userEvent } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { FailingTaskCommentAddApiFake } from '../../_fakes/task-comment/failing-task-comment-add-api.fake';
import { TaskCommentApiFake } from '../../_fakes/task-comment/task-comment-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openTasks } from '../../_fixtures/task/task-routes';

describe('typed comments in the task editor', () => {
  it('asks before leaving with a typed comment and keeps it on Keep editing', async () => {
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
    const user = userEvent.setup();

    await user.type(await screen.findByLabelText('New comment'), 'Called the plumber');
    await user.press(screen.getByRole('button', { name: 'Back to tasks' }));

    expect(screen.getByText('Discard your changes?')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Save changes' })).toBeNull();

    await user.press(screen.getByRole('button', { name: 'Keep editing' }));

    expect(screen.queryByText('Discard your changes?')).toBeNull();
    expect(screen.getByLabelText('New comment')).toHaveDisplayValue('Called the plumber');
  });

  it('asks before leaving with a changed comment edit', async () => {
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
    await user.type(screen.getByLabelText('Edit comment'), ' at noon');
    await user.press(screen.getByRole('button', { name: 'Back to tasks' }));

    expect(screen.getByText('Discard your changes?')).toBeOnTheScreen();
  });

  it('keeps the typed comment and explains when the server does not confirm the add', async () => {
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
    const taskCommentApi = new FailingTaskCommentAddApiFake(new Error('Offline'));
    await openTasks(createAppClientsFake({ taskApi, taskCommentApi }), '/tasks/a');
    const user = userEvent.setup();

    await user.type(await screen.findByLabelText('New comment'), 'Called the plumber');
    await user.press(screen.getByRole('button', { name: 'Add comment' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'The server did not confirm the new comment. ' +
        'Open the task again to see whether it was added.'
    );
    expect(screen.getByLabelText('New comment')).toHaveDisplayValue('Called the plumber');
    expect(taskCommentApi.addedRequests).toEqual([{ taskId: 'a', text: 'Called the plumber' }]);
  });
});
