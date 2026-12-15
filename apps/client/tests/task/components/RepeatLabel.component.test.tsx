import { screen, within } from '@testing-library/react-native';

import { ClockClientFake } from '../../_fakes/clock/clock-client.fake';
import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openTasks } from '../../_fixtures/task/task-routes';

describe('repeats in the task list', () => {
  it('shows the repeat icon and text before the due text of a repeating task, and none on a one-time task', async () => {
    const taskApi = new TaskApiFake([
      {
        id: 'a',
        createdAt: '2026-12-10T10:00:00.000Z',
        status: 'ready' as const,
        title: 'Water plants',
        steps: [
          {
            id: 's1',
            title: 'Water plants',
            estimateSeconds: 300,
            status: 'ready' as const,
            timeSpentSeconds: null,
          },
        ],
        due: { date: '2026-12-18', time: null },
        repeat: {
          type: 'dueDates' as const,
          rule: { frequency: 'daily' as const, interval: 1, skipWeekends: false },
          ends: { type: 'never' as const },
        },
      },
      {
        id: 'b',
        createdAt: '2026-12-10T11:00:00.000Z',
        status: 'ready' as const,
        title: 'Renew passport',
        steps: [
          {
            id: 's2',
            title: 'Renew passport',
            estimateSeconds: 300,
            status: 'ready' as const,
            timeSpentSeconds: null,
          },
        ],
        due: { date: '2026-12-19', time: null },
        repeat: null,
      },
    ]);
    const clock = new ClockClientFake(new Date('2026-12-18T15:00:00.000Z'));

    await openTasks(createAppClientsFake({ taskApi, clock }));

    const repeatingRow = await screen.findByRole('link', { name: 'Water plants' });
    const repeatMark = within(repeatingRow).getByLabelText('Repeats daily');
    expect(within(repeatMark).getByText('daily ·')).toBeOnTheScreen();
    const rowTexts = within(repeatingRow)
      .getAllByText(/^(daily ·|due today)$/)
      .map(text => text.props.children);
    expect(rowTexts).toEqual(['daily ·', 'due today']);

    const oneTimeRow = screen.getByRole('link', { name: 'Renew passport' });
    expect(within(oneTimeRow).getByText('due tomorrow')).toBeOnTheScreen();
    expect(within(oneTimeRow).queryByLabelText(/^Repeats/)).toBeNull();
  });
});
