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

describe('a recurring task marked done in the task editor', () => {
  it('shows the Ready status, the next due date, and its step back at Ready', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      status: 'started' as const,
      due: { date: '2026-12-14', time: null },
      repeat: {
        type: 'dueDates' as const,
        rule: { frequency: 'weekly' as const, interval: 1, days: ['monday' as const] },
        ends: { type: 'never' as const },
      },
      title: 'Take out recycling',
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Take out recycling',
          estimateSeconds: 300,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    const taskApi = new TaskApiFake([task], '2026-12-18T06:00:00.000Z');
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await screen.findByLabelText('Title');

    await user.press(screen.getByRole('checkbox', { name: 'Mark Take out recycling done' }));
    await user.press(screen.getByRole('button', { name: 'Mark done' }));

    expect(await screen.findByDisplayValue('2026-12-21')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Status, Ready' })).toBeOnTheScreen();
    expect(
      screen.getByRole('checkbox', { name: 'Mark Take out recycling done', checked: false })
    ).toBeOnTheScreen();
    expect(screen.queryByText('Unsaved changes')).toBeNull();
  });

  it('keeps a weekly repeat on Monday on Mondays after the user moves its due date to Wednesday the 23rd', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      status: 'ready' as const,
      due: { date: '2026-12-14', time: null },
      repeat: {
        type: 'dueDates' as const,
        rule: { frequency: 'weekly' as const, interval: 1, days: ['monday' as const] },
        ends: { type: 'never' as const },
      },
      title: 'Take out recycling',
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Take out recycling',
          estimateSeconds: 300,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    const taskApi = new TaskApiFake([task], '2026-12-18T06:00:00.000Z');
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await user.clear(await screen.findByLabelText('Due date'));
    await user.type(screen.getByLabelText('Due date'), '2026-12-23');
    await act(() => jest.advanceTimersByTimeAsync(1000));
    expect(await screen.findByText('All changes saved')).toBeOnTheScreen();
    await user.press(screen.getByRole('checkbox', { name: 'Mark Take out recycling done' }));
    await user.press(screen.getByRole('button', { name: 'Mark done' }));

    expect(
      await screen.findByRole('checkbox', { name: 'Mark Take out recycling done', checked: false })
    ).toBeOnTheScreen();
    expect(screen.getByLabelText('Due date')).toHaveDisplayValue('2026-12-28');
    expect(taskApi.tasks.map(saved => saved.due)).toEqual([{ date: '2026-12-28', time: null }]);
  });
});
