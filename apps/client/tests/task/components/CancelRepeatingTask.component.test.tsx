import { act, userEvent } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openTasks } from '../../_fixtures/task/task-routes';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('canceling a repeating task from the status menu', () => {
  it('asks first, keeps the task with Keep task, and ends its repeat with Cancel task', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      status: 'ready' as const,
      due: { date: '2026-12-11', time: null },
      repeat: {
        type: 'dueDates' as const,
        rule: { frequency: 'daily' as const, interval: 1, skipWeekends: false },
        ends: { type: 'never' as const },
      },
      title: 'Stretch',
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Stretch',
          estimateSeconds: 300,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    const taskApi = new TaskApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await user.press(await screen.findByRole('button', { name: 'Status, Ready' }));
    await user.press(screen.getByRole('menuitem', { name: 'Canceled' }));

    expect(screen.getByText('Cancel this recurring task?')).toBeOnTheScreen();
    expect(screen.getByText('The repeat ends, and the task will not come back.')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Keep task' }));

    expect(screen.queryByText('Cancel this recurring task?')).toBeNull();
    expect(screen.getByRole('button', { name: 'Status, Ready' })).toBeOnTheScreen();
    expect(taskApi.savedRequests).toEqual([]);

    await user.press(screen.getByRole('button', { name: 'Status, Ready' }));
    await user.press(screen.getByRole('menuitem', { name: 'Canceled' }));
    await user.press(screen.getByRole('button', { name: 'Cancel task' }));
    await act(() => jest.advanceTimersByTimeAsync(0));

    expect(await screen.findByRole('button', { name: 'Status, Canceled' })).toBeOnTheScreen();
    expect(taskApi.tasks[0]).toMatchObject({
      status: 'canceled',
      due: { date: '2026-12-11', time: null },
      repeat: null,
    });
  });

  it('cancels a task without a repeat at once, without asking', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      status: 'ready' as const,
      due: null,
      repeat: null,
      title: 'Read',
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Read',
          estimateSeconds: 300,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    const taskApi = new TaskApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await user.press(await screen.findByRole('button', { name: 'Status, Ready' }));
    await user.press(screen.getByRole('menuitem', { name: 'Canceled' }));

    expect(screen.queryByText('Cancel this recurring task?')).toBeNull();
    expect(await screen.findByRole('button', { name: 'Status, Canceled' })).toBeOnTheScreen();
  });
});
