import { userEvent, within } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openTasks } from '../../_fixtures/task/task-routes';

describe('the repeat in the task editor', () => {
  it('shows the repeat and that it never ends in the rows under Due of a repeating task', async () => {
    const taskApi = new TaskApiFake([
      {
        id: 'a',
        createdAt: '2026-12-10T10:00:00.000Z',
        lastCompletedAt: null,
        completionCount: 0,
        status: 'ready' as const,
        priority: 'none' as const,
        notes: '',
        title: 'Water plants',
        groups: [],
        steps: [
          {
            id: 's1',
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
        due: { date: '2026-12-14', time: null, isOptional: false },
        repeat: {
          type: 'dueDates' as const,
          ifMissed: 'oweAll' as const,
          rule: { frequency: 'weekly' as const, interval: 1, days: ['monday' as const] },
          ends: { type: 'never' as const },
        },
      },
    ]);

    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');

    const repeatRow = await screen.findByRole('button', { name: 'Repeat, Weekly on Monday' });
    expect(within(repeatRow).getByText('Weekly on Monday')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Ends, Never' })).toBeOnTheScreen();
  });

  it('says that a one-time task does not repeat, with no row for its end', async () => {
    const taskApi = new TaskApiFake([
      {
        id: 'b',
        createdAt: '2026-12-10T11:00:00.000Z',
        lastCompletedAt: null,
        completionCount: 0,
        status: 'ready' as const,
        priority: 'none' as const,
        notes: '',
        title: 'Renew passport',
        groups: [],
        steps: [
          {
            id: 's2',
            title: 'Renew passport',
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
        due: { date: '2026-12-19', time: null, isOptional: false },
        repeat: null,
      },
    ]);

    await openTasks(createAppClientsFake({ taskApi }), '/tasks/b');

    expect(await screen.findByRole('button', { name: 'Due, Sat, Dec 19' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: "Repeat, Doesn't repeat" })).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: /^Ends, / })).toBeNull();
  });

  it('shows the chosen repeat in the Repeat row as soon as Set date is pressed', async () => {
    const taskApi = new TaskApiFake([
      {
        id: 'c',
        createdAt: '2026-12-10T12:00:00.000Z',
        lastCompletedAt: null,
        completionCount: 0,
        status: 'ready' as const,
        priority: 'none' as const,
        notes: '',
        title: 'Take out recycling',
        groups: [],
        steps: [
          {
            id: 's3',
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
        due: { date: '2026-12-14', time: null, isOptional: false },
        repeat: null,
      },
    ]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/c');
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: /^Due, / }));
    const dialog = screen.getByLabelText('Choose the due date');
    await user.press(within(dialog).getByRole('button', { name: 'Repeat, Does not repeat' }));
    await user.press(screen.getByRole('radio', { name: 'Weekly on Monday' }));
    await user.press(within(dialog).getByRole('button', { name: 'Set date' }));

    expect(screen.getByRole('button', { name: 'Repeat, Weekly on Monday' })).toBeOnTheScreen();
    expect(taskApi.savedRequests).toEqual([]);
  });
});
