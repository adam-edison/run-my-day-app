import { act, userEvent, within } from '@testing-library/react-native';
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
  it('shows the completion confirmation, then the Ready status, the next due date, and its step back at Ready, after its last step is marked done', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      completionCount: 0,
      status: 'started' as const,
      priority: 'none' as const,
      notes: '',
      due: { date: '2026-12-14', time: null, isOptional: false },
      repeat: {
        type: 'dueDates' as const,
        ifMissed: 'oweAll' as const,
        rule: { frequency: 'weekly' as const, interval: 1, days: ['monday' as const] },
        ends: { type: 'never' as const },
      },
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
    const taskApi = new TaskApiFake([task], '2026-12-18T06:00:00.000Z');
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await screen.findByLabelText('Title');

    await user.press(screen.getByRole('checkbox', { name: 'Mark Take out recycling done' }));
    await user.press(screen.getByRole('button', { name: 'Mark done' }));

    expect(await screen.findByText('Completed. Next due Mon, Dec 21.')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Status, Done' })).toBeOnTheScreen();

    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(screen.getByRole('button', { name: 'Due, Mon, Dec 21' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Status, Ready' })).toBeOnTheScreen();
    expect(
      screen.getByRole('checkbox', { name: 'Mark Take out recycling done', checked: false })
    ).toBeOnTheScreen();
    expect(screen.queryByText('Unsaved changes')).toBeNull();
  });

  it('moves only the due date: weekly on Monday, moved to Wednesday the 23rd, completes to Monday the 28th', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      completionCount: 0,
      status: 'ready' as const,
      priority: 'none' as const,
      notes: '',
      due: { date: '2026-12-14', time: null, isOptional: false },
      repeat: {
        type: 'dueDates' as const,
        ifMissed: 'oweAll' as const,
        rule: { frequency: 'weekly' as const, interval: 1, days: ['monday' as const] },
        ends: { type: 'never' as const },
      },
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
    const taskApi = new TaskApiFake([task], '2026-12-18T06:00:00.000Z');
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await user.press(await screen.findByRole('button', { name: /^Due, / }));
    const dialog = screen.getByLabelText('Choose the due date');
    await user.clear(within(dialog).getByLabelText('Date'));
    await user.type(within(dialog).getByLabelText('Date'), '2026-12-23');
    await user.press(within(dialog).getByRole('button', { name: 'Set date' }));
    await act(() => jest.advanceTimersByTimeAsync(1000));
    expect(await screen.findByText('All changes saved')).toBeOnTheScreen();
    await user.press(screen.getByRole('checkbox', { name: 'Mark Take out recycling done' }));
    await user.press(screen.getByRole('button', { name: 'Mark done' }));

    expect(
      await screen.findByRole('checkbox', { name: 'Mark Take out recycling done', checked: false })
    ).toBeOnTheScreen();
    await act(() => jest.advanceTimersByTimeAsync(1000));
    expect(screen.getByRole('button', { name: 'Due, Mon, Dec 28' })).toBeOnTheScreen();
    expect(taskApi.tasks.map(saved => saved.due)).toEqual([
      { date: '2026-12-28', time: null, isOptional: false },
    ]);
  });
});
