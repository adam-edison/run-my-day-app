import { act, userEvent } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { ClockClientFake } from '../../_fakes/clock/clock-client.fake';
import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openTasks } from '../../_fixtures/task/task-routes';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('the completion confirmation of a recurring task in the task editor', () => {
  it('shows Done and the struck-through due date, then Ready and the next due date, with a toast that undoes the completion', async () => {
    const repeat = {
      type: 'dueDates' as const,
      ifMissed: 'oweAll' as const,
      rule: { frequency: 'weekly' as const, interval: 1, days: ['monday' as const] },
      ends: { type: 'never' as const },
    };
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      completionCount: 0,
      priority: 'none' as const,
      notes: '',
      status: 'ready' as const,
      due: { date: '2026-12-14', time: null, isOptional: false },
      repeat,
      title: 'Take out recycling',
      groups: [],
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Take out recycling',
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
    const taskApi = new TaskApiFake([task], '2026-12-13T15:00:00.000Z');
    const clock = new ClockClientFake(new Date('2026-12-13T15:00:00.000Z'));
    await openTasks(createAppClientsFake({ taskApi, clock }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await user.press(await screen.findByRole('button', { name: 'Status, Ready' }));
    await user.press(screen.getByRole('menuitem', { name: 'Done' }));
    await user.press(screen.getByRole('button', { name: 'Complete all steps' }));

    expect(await screen.findByRole('button', { name: 'Status, Done' })).toBeOnTheScreen();
    expect(screen.getByText('Tomorrow (Mon 14th)')).toHaveStyle({
      textDecorationLine: 'line-through',
    });
    expect(screen.getByText('Completed. Next due Mon, Dec 21.')).toBeOnTheScreen();

    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(screen.getByRole('button', { name: 'Status, Ready' })).toBeOnTheScreen();
    expect(screen.getByText('Dec 21')).not.toHaveStyle({
      textDecorationLine: 'line-through',
    });
    expect(screen.getByText('Completed. Next due Mon, Dec 21.')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Undo the completion' }));

    expect(
      await screen.findByRole('button', { name: 'Due, Tomorrow (Mon 14th)' })
    ).toBeOnTheScreen();
    expect(screen.queryByText('Completed. Next due Mon, Dec 21.')).not.toBeOnTheScreen();
    expect(taskApi.tasks[0]).toMatchObject({ status: 'ready', due: { date: '2026-12-14' } });
  });

  it('closes the toast with its Close button and keeps the completion, and closes it when the title changes next', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      completionCount: 0,
      priority: 'none' as const,
      notes: '',
      status: 'ready' as const,
      due: { date: '2026-12-13', time: '09:30', isOptional: false },
      repeat: {
        type: 'dueDates' as const,
        ifMissed: 'oweAll' as const,
        rule: { frequency: 'daily' as const, interval: 1, skipWeekends: false },
        ends: { type: 'never' as const },
      },
      title: 'Water plants',
      groups: [],
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Water plants',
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
    const taskApi = new TaskApiFake([task], '2026-12-13T15:00:00.000Z');
    const clock = new ClockClientFake(new Date('2026-12-13T15:00:00.000Z'));
    await openTasks(createAppClientsFake({ taskApi, clock }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await user.press(await screen.findByRole('button', { name: 'Status, Ready' }));
    await user.press(screen.getByRole('menuitem', { name: 'Done' }));
    await user.press(screen.getByRole('button', { name: 'Complete all steps' }));

    expect(
      await screen.findByText('Completed. Next due Tomorrow (Mon 14th) 09:30.')
    ).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Close' }));

    expect(
      screen.queryByText('Completed. Next due Tomorrow (Mon 14th) 09:30.')
    ).not.toBeOnTheScreen();
    expect(
      await screen.findByRole('button', { name: 'Due, Tomorrow (Mon 14th) 09:30' })
    ).toBeOnTheScreen();
    expect(taskApi.tasks[0]).toMatchObject({ status: 'ready', due: { date: '2026-12-14' } });

    await user.press(screen.getByRole('button', { name: 'Undo' }));
    expect(
      await screen.findByRole('button', { name: 'Due, Today (Sun 13th) 09:30, overdue' })
    ).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Status, Ready' }));
    await user.press(screen.getByRole('menuitem', { name: 'Done' }));
    await user.press(screen.getByRole('button', { name: 'Complete all steps' }));

    expect(
      await screen.findByText('Completed. Next due Tomorrow (Mon 14th) 09:30.')
    ).toBeOnTheScreen();

    await user.type(screen.getByLabelText('Title'), ' daily');

    expect(
      screen.queryByText('Completed. Next due Tomorrow (Mon 14th) 09:30.')
    ).not.toBeOnTheScreen();
  });
});
