import { userEvent, within } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openTasks } from '../../_fixtures/task/task-routes';

describe('specific dates and repeat ends in the date picker', () => {
  it('saves a repeat on December 16 and December 18 chosen on the specific dates calendar', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      status: 'ready' as const,
      due: { date: '2026-12-15', time: null },
      repeat: null,
      title: 'Visit the dentist',
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Visit the dentist',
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
    await user.press(screen.getByRole('button', { name: 'Repeat, Does not repeat' }));
    await user.press(screen.getByRole('radio', { name: 'Custom' }));
    await user.press(screen.getByRole('button', { name: 'Repeat by, By due dates' }));
    await user.press(screen.getByRole('radio', { name: 'By specific dates' }));
    const specificDates = screen.getByLabelText('Specific dates');
    await user.press(within(specificDates).getByRole('button', { name: 'December 18, 2026' }));
    await user.press(within(specificDates).getByRole('button', { name: 'December 16, 2026' }));

    expect(await screen.findByText('All changes saved')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Back to tasks' }));

    expect(await screen.findByLabelText('Repeats on 2 specific dates')).toBeOnTheScreen();
    expect(taskApi.tasks.map(saved => saved.repeat)).toEqual([
      { type: 'specificDates', dates: ['2026-12-16', '2026-12-18'] },
    ]);
  });

  it('saves a daily repeat that ends after 5 times', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      status: 'ready' as const,
      due: { date: '2026-12-15', time: null },
      repeat: null,
      title: 'Take medicine',
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Take medicine',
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
    await user.press(screen.getByRole('button', { name: 'Repeat, Does not repeat' }));
    await user.press(screen.getByRole('radio', { name: 'Daily' }));
    await user.press(screen.getByRole('button', { name: 'Repeat ends, Endless' }));
    await user.press(screen.getByRole('radio', { name: 'End by a repeat count' }));
    await user.type(screen.getByLabelText('Repeat count'), '5');

    expect(await screen.findByText('All changes saved')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Back to tasks' }));

    expect(await screen.findByLabelText('Repeats daily, 5 times left')).toBeOnTheScreen();
    expect(taskApi.tasks.map(saved => saved.repeat)).toEqual([
      {
        type: 'dueDates',
        rule: { frequency: 'daily', interval: 1, skipWeekends: false },
        ends: { type: 'afterCount', count: 5 },
      },
    ]);
  });
});
