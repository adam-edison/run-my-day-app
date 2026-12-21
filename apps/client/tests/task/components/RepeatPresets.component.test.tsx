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

describe('the Repeat control in the due date dialog', () => {
  it('shows each chosen preset and saves the last one when Set date is pressed', async () => {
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
    const taskApi = new TaskApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const presets = [
      'Daily',
      'Weekly on Monday',
      'Every weekday',
      'Monthly on the 14th',
      'Yearly on December 14',
    ];

    await user.press(await screen.findByRole('button', { name: 'Open the due date dialog' }));
    const dialog = screen.getByLabelText('Choose the due date');
    for (const preset of presets) {
      await user.press(within(dialog).getByRole('button', { name: /^Repeat, / }));
      await user.press(screen.getByRole('radio', { name: preset }));
      expect(within(dialog).getByRole('button', { name: `Repeat, ${preset}` })).toBeOnTheScreen();
    }
    await user.press(within(dialog).getByRole('button', { name: 'Set date' }));
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(taskApi.savedRequests.map(request => request.repeat)).toEqual([
      {
        type: 'dueDates',
        ifMissed: 'oweAll',
        rule: { frequency: 'yearly', interval: 1, month: 12, day: 14 },
        ends: { type: 'never' },
      },
    ]);
  });

  it('removes the repeat with the X inside the Repeat control', async () => {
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
    const taskApi = new TaskApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await user.press(await screen.findByRole('button', { name: 'Open the due date dialog' }));
    const dialog = screen.getByLabelText('Choose the due date');
    expect(
      within(dialog).getByRole('button', { name: 'Repeat, Weekly on Monday' })
    ).toBeOnTheScreen();
    await user.press(within(dialog).getByRole('button', { name: 'Remove the repeat' }));
    expect(
      within(dialog).getByRole('button', { name: 'Repeat, Does not repeat' })
    ).toBeOnTheScreen();
    expect(within(dialog).queryByRole('button', { name: 'Remove the repeat' })).toBeNull();
    await user.press(within(dialog).getByRole('button', { name: 'Set date' }));
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(taskApi.savedRequests.map(({ due, repeat }) => ({ due, repeat }))).toEqual([
      { due: { date: '2026-12-14', time: null, isOptional: false }, repeat: null },
    ]);
  });

  it('saves nothing when the dialog closes after a preset is chosen', async () => {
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
    const taskApi = new TaskApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await user.press(await screen.findByRole('button', { name: 'Open the due date dialog' }));
    const dialog = screen.getByLabelText('Choose the due date');
    await user.press(within(dialog).getByRole('button', { name: 'Repeat, Does not repeat' }));
    await user.press(screen.getByRole('radio', { name: 'Daily' }));
    await user.press(within(dialog).getByRole('button', { name: 'Close' }));
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(taskApi.savedRequests).toEqual([]);
  });
});
