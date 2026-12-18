import { userEvent } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { FailingTaskDeleteApiFake } from '../../_fakes/task/failing-task-delete-api.fake';
import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openTasks } from '../../_fixtures/task/task-routes';

describe('task deletion in the task editor', () => {
  it('keeps the task on Cancel and deletes it only when confirmed', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      status: 'ready' as const,
      priority: 'none' as const,
      notes: '',
      due: null,
      repeat: null,
      title: 'Pay rent',
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Transfer money',
          estimateSeconds: 300,
          loopCount: 1,
          waitForDone: false,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    const taskApi = new TaskApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi }));
    const user = userEvent.setup();

    await user.press(await screen.findByRole('link', { name: 'Pay rent' }));
    await user.press(await screen.findByRole('button', { name: 'Delete task' }));

    expect(screen.getByText('Delete this task?')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Close' })).toBeNull();
    expect(taskApi.deletedTasks).toEqual([]);

    await user.press(screen.getByRole('button', { name: 'Cancel' }));

    expect(screen.queryByText('Delete this task?')).toBeNull();
    expect(taskApi.tasks).toEqual([task]);

    await user.press(screen.getByRole('button', { name: 'Delete task' }));
    await user.press(screen.getByRole('button', { name: 'Delete' }));

    expect(await screen.findByText('No tasks yet.')).toBeOnTheScreen();
    expect(screen.queryByRole('link', { name: 'Pay rent' })).toBeNull();
    expect(taskApi.deletedTasks).toEqual([{ id: 'a' }]);
  });

  it('keeps the task on screen and explains how to check it after an unconfirmed delete', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      status: 'ready' as const,
      priority: 'none' as const,
      notes: '',
      due: null,
      repeat: null,
      title: 'Pay rent',
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Transfer money',
          estimateSeconds: 300,
          loopCount: 1,
          waitForDone: false,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    const taskApi = new FailingTaskDeleteApiFake(task, new Error('Offline'));
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup();

    await screen.findByDisplayValue('Pay rent');
    await user.press(screen.getByRole('button', { name: 'Delete task' }));
    await user.press(screen.getByRole('button', { name: 'Delete' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'The server did not confirm the deletion. See whether your task list still has it.'
    );
    expect(screen.getByDisplayValue('Pay rent')).toBeOnTheScreen();
    expect(taskApi.deletedTasks).toEqual([{ id: 'a' }]);
  });
});
