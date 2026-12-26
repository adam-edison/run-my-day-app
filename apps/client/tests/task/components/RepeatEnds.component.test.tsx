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

describe('the Repeat ends control in the due date dialog', () => {
  it('offers each Repeat ends choice, sets the repeat count in its dialog, and saves it with Set date', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      completionCount: 0,
      status: 'ready' as const,
      priority: 'none' as const,
      notes: '',
      due: { date: '2026-12-14', time: null, isOptional: false },
      repeat: null,
      title: 'Take antibiotics',
      groups: [],
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Take antibiotics',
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
    expect(within(dialog).queryByRole('button', { name: /^Repeat ends, / })).toBeNull();
    await user.press(within(dialog).getByRole('button', { name: "Repeat, Doesn't repeat" }));
    await user.press(screen.getByRole('menuitem', { name: 'Daily' }));
    await user.press(within(dialog).getByRole('button', { name: 'Repeat ends, Endless' }));
    expect(screen.getByRole('menuitem', { name: 'Endless' })).toBeOnTheScreen();
    expect(screen.getByRole('menuitem', { name: 'End by a date' })).toBeOnTheScreen();
    expect(screen.getByRole('menuitem', { name: 'End by a repeat count' })).toBeOnTheScreen();
    await user.press(screen.getByRole('menuitem', { name: 'End by a repeat count' }));
    expect(screen.getByText('Choose the repeat count')).toBeOnTheScreen();
    await user.type(screen.getByPlaceholderText('Type a number'), '2');
    await user.press(screen.getByRole('button', { name: 'Set' }));
    expect(screen.queryByText('Choose the repeat count')).toBeNull();
    expect(
      within(dialog).getByRole('button', { name: 'Repeat ends, After 2 times, 2 left' })
    ).toBeOnTheScreen();
    await user.press(within(dialog).getByRole('button', { name: 'Set date' }));
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(taskApi.savedRequests.map(request => request.repeat)).toEqual([
      {
        type: 'dueDates',
        ifMissed: 'oweAll',
        rule: { frequency: 'daily', interval: 1, skipWeekends: false },
        ends: { type: 'afterCount', count: 2, completedCount: 0 },
      },
    ]);
  });

  it('saves an endless repeat when Endless replaces a repeat count', async () => {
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
        rule: { frequency: 'daily' as const, interval: 1, skipWeekends: false },
        ends: { type: 'afterCount' as const, count: 3, completedCount: 0 },
      },
      title: 'Take antibiotics',
      groups: [],
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Take antibiotics',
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
    await user.press(
      within(dialog).getByRole('button', { name: 'Repeat ends, After 3 times, 3 left' })
    );
    await user.press(screen.getByRole('menuitem', { name: 'Endless' }));
    expect(within(dialog).getByRole('button', { name: 'Repeat ends, Endless' })).toBeOnTheScreen();
    await user.press(within(dialog).getByRole('button', { name: 'Set date' }));
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(taskApi.savedRequests.map(request => request.repeat)).toEqual([
      {
        type: 'dueDates',
        ifMissed: 'oweAll',
        rule: { frequency: 'daily', interval: 1, skipWeekends: false },
        ends: { type: 'never' },
      },
    ]);
  });

  it('opens the end date calendar on End by a date, blocks days before the due date, and shows the pressed date in the Repeat ends box', async () => {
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
        rule: { frequency: 'daily' as const, interval: 1, skipWeekends: false },
        ends: { type: 'never' as const },
      },
      title: 'Water the garden',
      groups: [],
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Water the garden',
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
    await user.press(within(dialog).getByRole('button', { name: 'Repeat ends, Endless' }));
    await user.press(screen.getByRole('menuitem', { name: 'End by a date' }));
    const endCalendar = screen.getByLabelText('Choose the end date');
    expect(within(endCalendar).getByText('December 2026')).toBeOnTheScreen();
    expect(within(endCalendar).getByText('Choose a date on or after Dec 14')).toBeOnTheScreen();
    expect(within(endCalendar).getByRole('button', { name: 'December 13, 2026' })).toBeDisabled();
    expect(within(endCalendar).getByRole('button', { name: 'December 14, 2026' })).toBeEnabled();
    await user.press(within(endCalendar).getByRole('button', { name: 'December 15, 2026' }));
    expect(screen.queryByLabelText('Choose the end date')).toBeNull();
    expect(
      within(dialog).getByRole('button', { name: 'Repeat ends, On Dec 15' })
    ).toBeOnTheScreen();
    await user.press(within(dialog).getByRole('button', { name: 'Set date' }));
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(taskApi.savedRequests.map(request => request.repeat)).toEqual([
      {
        type: 'dueDates',
        ifMissed: 'oweAll',
        rule: { frequency: 'daily', interval: 1, skipWeekends: false },
        ends: { type: 'onDate', date: '2026-12-15' },
      },
    ]);
  });
});
