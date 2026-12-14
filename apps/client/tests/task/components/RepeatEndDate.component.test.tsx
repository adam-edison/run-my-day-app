import { userEvent, within } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openTasks } from '../../_fixtures/task/task-routes';

describe('the end date picker of a repeat', () => {
  it('saves December 31, 2026 as the end date after choosing it on the end date calendar', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      status: 'ready' as const,
      due: { date: '2026-12-15', time: null },
      repeat: {
        type: 'dueDates' as const,
        rule: { frequency: 'daily' as const, interval: 1, skipWeekends: false },
        ends: { type: 'onDate' as const, date: '2026-12-20' },
      },
      title: 'Stretch',
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Stretch',
          estimateSeconds: 300,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    const taskApi = new TaskApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: 'Open the date picker' }));
    expect(screen.getByLabelText('End date')).toHaveDisplayValue('2026-12-20');
    await user.press(screen.getByRole('button', { name: 'Open the end date picker' }));
    const calendar = screen.getByLabelText('End date calendar');
    expect(within(calendar).getByRole('button', { name: 'December 20, 2026' })).toBeOnTheScreen();
    await user.press(within(calendar).getByRole('button', { name: 'December 31, 2026' }));

    expect(await screen.findByText('All changes saved')).toBeOnTheScreen();
    expect(screen.getByLabelText('End date')).toHaveDisplayValue('2026-12-31');
    expect(screen.queryByLabelText('End date calendar')).not.toBeOnTheScreen();
    expect(taskApi.tasks.map(saved => saved.repeat)).toEqual([
      {
        type: 'dueDates',
        rule: { frequency: 'daily', interval: 1, skipWeekends: false },
        ends: { type: 'onDate', date: '2026-12-31' },
      },
    ]);
  });
});
