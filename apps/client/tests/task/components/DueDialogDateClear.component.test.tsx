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

describe('the clear button of the date field in the date dialog', () => {
  it('saves no due date, no due time, and no repeat after the X and Set date', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      completionCount: 0,
      status: 'ready' as const,
      priority: 'none' as const,
      due: { date: '2026-12-16', time: '09:30', isOptional: false },
      repeat: {
        type: 'dueDates' as const,
        ifMissed: 'oweAll' as const,
        rule: { frequency: 'daily' as const, interval: 1, skipWeekends: false },
        ends: { type: 'onDate' as const, date: '2026-12-31' },
      },
      title: 'Water the plants',
      notes: '',
      groups: [],
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Water the plants',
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
    const taskApi = new TaskApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await user.press(await screen.findByRole('button', { name: /^Due, / }));
    const dialog = screen.getByLabelText('Choose the due date');
    await user.press(within(dialog).getByRole('button', { name: 'Clear the date' }));
    await user.press(within(dialog).getByRole('button', { name: 'Set date' }));
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(screen.queryByLabelText('Choose the due date')).toBeNull();
    expect(screen.getByRole('button', { name: 'Due, No due date' })).toBeOnTheScreen();
    expect(taskApi.savedRequests.map(({ due, repeat }) => ({ due, repeat }))).toEqual([
      { due: null, repeat: null },
    ]);
  });

  it('keeps the dialog open with a message and the repeat when the date is emptied by typing', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      completionCount: 0,
      status: 'ready' as const,
      priority: 'none' as const,
      due: { date: '2026-12-14', time: null, isOptional: false },
      repeat: {
        type: 'dueDates' as const,
        ifMissed: 'oweAll' as const,
        rule: { frequency: 'weekly' as const, interval: 1, days: ['monday' as const] },
        ends: { type: 'never' as const },
      },
      title: 'Take out recycling',
      notes: '',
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
    const taskApi = new TaskApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await user.press(await screen.findByRole('button', { name: /^Due, / }));
    const dialog = screen.getByLabelText('Choose the due date');
    await user.clear(within(dialog).getByLabelText('Date'));
    await user.press(within(dialog).getByRole('button', { name: 'Set date' }));
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(
      within(dialog).getByText(
        'A repeating task needs a due date. Enter a date, or remove the repeat.'
      )
    ).toBeOnTheScreen();
    expect(screen.getByLabelText('Choose the due date')).toBeOnTheScreen();
    expect(
      within(dialog).getByRole('button', { name: 'Repeat, Weekly on Monday' })
    ).toBeOnTheScreen();
    expect(taskApi.savedRequests).toEqual([]);
  });

  it('shows no X while the date field is empty', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      completionCount: 0,
      status: 'ready' as const,
      priority: 'none' as const,
      due: null,
      repeat: null,
      title: 'Call the bank',
      notes: '',
      groups: [],
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Call the bank',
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
    const taskApi = new TaskApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await user.press(await screen.findByRole('button', { name: /^Due, / }));
    const dialog = screen.getByLabelText('Choose the due date');

    expect(within(dialog).getByLabelText('Date')).toHaveDisplayValue('');
    expect(within(dialog).queryByRole('button', { name: 'Clear the date' })).toBeNull();
  });
});
