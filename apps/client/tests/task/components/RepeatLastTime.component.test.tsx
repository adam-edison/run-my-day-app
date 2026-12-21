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

describe('a repeat count of 1 in the due date dialog', () => {
  it('shows the last time note under Repeat ends and saves the count with Set date', async () => {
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

    await user.press(await screen.findByRole('button', { name: 'Open the due date dialog' }));
    const dialog = screen.getByLabelText('Choose the due date');
    await user.press(within(dialog).getByRole('button', { name: 'Repeat ends, Never' }));
    await user.press(screen.getByRole('radio', { name: 'End by a repeat count' }));
    const countPanel = screen.getByLabelText('Choose the repeat count');
    await user.type(within(countPanel).getByLabelText('Number of times'), '1');
    await user.press(within(countPanel).getByRole('button', { name: 'Set' }));
    expect(
      within(dialog).getByText('This will be the last time this task comes due.')
    ).toBeOnTheScreen();
    await user.press(within(dialog).getByRole('button', { name: 'Set date' }));
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(screen.queryByLabelText('Choose the due date')).toBeNull();
    expect(taskApi.savedRequests.map(request => request.repeat)).toEqual([
      {
        type: 'dueDates',
        ifMissed: 'oweAll',
        rule: { frequency: 'daily', interval: 1, skipWeekends: false },
        ends: { type: 'afterCount', count: 1, completedCount: 0 },
      },
    ]);
  });
});
