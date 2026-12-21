import { screen, within } from '@testing-library/react-native';

import { ClockClientFake } from '../../_fakes/clock/clock-client.fake';
import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openTasks } from '../../_fixtures/task/task-routes';

describe('repeats in the task list', () => {
  it('shows the due date, then the repeat icon and the shortest rule without how it ends', async () => {
    const taskApi = new TaskApiFake([
      {
        id: 'a',
        createdAt: '2026-12-10T10:00:00.000Z',
        lastCompletedAt: null,
        completionCount: 0,
        status: 'ready' as const,
        priority: 'none' as const,
        notes: '',
        title: 'Call the bank',
        groups: [],
        steps: [
          {
            id: 's1',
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
        due: { date: '2026-12-19', time: '13:55', isOptional: false },
        repeat: {
          type: 'dueDates' as const,
          ifMissed: 'oweAll' as const,
          rule: { frequency: 'daily' as const, interval: 1, skipWeekends: false },
          ends: { type: 'onDate' as const, date: '2026-12-20' },
        },
      },
    ]);
    const clock = new ClockClientFake(new Date('2026-12-18T15:00:00.000Z'));

    await openTasks(createAppClientsFake({ taskApi, clock }));

    const row = await screen.findByRole('link', { name: 'Call the bank' });
    const repeatMark = within(row).getByLabelText('Repeats daily');
    expect(within(repeatMark).getByText('daily')).toBeOnTheScreen();
    const rowTexts = within(row)
      .getAllByText(/^(daily|Tomorrow 13:55)$/)
      .map(text => text.props.children);
    expect(rowTexts).toEqual(['Tomorrow 13:55', 'daily']);
    expect(within(row).queryByText(/until/)).toBeNull();
  });
});
