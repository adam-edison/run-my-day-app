import { userEvent } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openTasks } from '../../_fixtures/task/task-routes';

describe('repeat settings in the task editor', () => {
  it('names the due date weekday on Weekly, saves the repeat, and shows its text in the list', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      status: 'ready' as const,
      due: { date: '2026-12-15', time: null },
      repeat: null,
      title: 'Take out recycling',
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Take out recycling',
          estimateSeconds: 300,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    const taskApi = new TaskApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: 'Repeats, Does not repeat' }));
    await user.press(screen.getByRole('radio', { name: 'Weekly on Tuesday' }));

    expect(await screen.findByText('All changes saved')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Repeats, Weekly on Tuesday' })).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Back to tasks' }));

    expect(await screen.findByLabelText('Repeats weekly on Tuesday')).toBeOnTheScreen();
    expect(screen.getByText('weekly on Tuesday ·')).toBeOnTheScreen();
    expect(taskApi.tasks.map(saved => saved.repeat)).toEqual([
      {
        rule: { frequency: 'weekly', interval: 1, days: ['tuesday'] },
        startDate: '2026-12-15',
      },
    ]);
  });

  it('names the day of the month on Monthly and the date on Yearly from the due date', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      status: 'ready' as const,
      due: { date: '2026-12-15', time: null },
      repeat: null,
      title: 'Pay rent',
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Pay rent',
          estimateSeconds: 300,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    await openTasks(createAppClientsFake({ taskApi: new TaskApiFake([task]) }), '/tasks/a');
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: 'Repeats, Does not repeat' }));

    expect(screen.getByRole('radio', { name: 'Monthly on the 15th' })).toBeOnTheScreen();
    expect(screen.getByRole('radio', { name: 'Yearly on December 15' })).toBeOnTheScreen();
  });

  it('saves a repeat 7 days after completion and shows it in the list', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      status: 'ready' as const,
      due: { date: '2026-12-15', time: null },
      repeat: null,
      title: 'Water plants',
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Water plants',
          estimateSeconds: 300,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    const taskApi = new TaskApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: 'Repeats, Does not repeat' }));
    await user.press(screen.getByRole('radio', { name: 'Custom' }));
    await user.clear(screen.getByLabelText('Every'));
    await user.type(screen.getByLabelText('Every'), '7');
    await user.press(screen.getByRole('button', { name: 'Unit, Weeks' }));
    await user.press(screen.getByRole('radio', { name: 'Days after completion' }));

    expect(await screen.findByText('All changes saved')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Back to tasks' }));

    expect(await screen.findByLabelText('Repeats 7 days after completion')).toBeOnTheScreen();
    expect(taskApi.tasks.map(saved => saved.repeat)).toEqual([
      {
        rule: { frequency: 'afterCompletion', interval: 7, unit: 'days' },
        startDate: '2026-12-15',
      },
    ]);
  });

  it('explains the Repeats and Unit settings next to them', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      status: 'ready' as const,
      due: { date: '2026-12-15', time: null },
      repeat: {
        rule: { frequency: 'afterCompletion' as const, interval: 7, unit: 'days' as const },
        startDate: '2026-12-15',
      },
      title: 'Water plants',
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Water plants',
          estimateSeconds: 300,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    await openTasks(createAppClientsFake({ taskApi: new TaskApiFake([task]) }), '/tasks/a');

    expect(
      await screen.findByText('Each time you complete the task, its due date moves forward.')
    ).toBeOnTheScreen();
    expect(
      screen.getByText(
        'Weeks, months, and years keep the rhythm: ' +
          'Mondays stay Mondays, even after a late finish. ' +
          'After completion keeps the gap: ' +
          '7 days after completion is always 7 days after you finish.'
      )
    ).toBeOnTheScreen();
  });
});
