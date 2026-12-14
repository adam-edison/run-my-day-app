import { userEvent } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openTasks } from '../../_fixtures/task/task-routes';

describe('custom repeat settings in the date picker', () => {
  it('saves a custom repeat every 3 days that skips weekends', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      status: 'ready' as const,
      due: { date: '2026-12-16', time: null },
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

    await user.press(await screen.findByRole('button', { name: 'Open the date picker' }));
    await user.press(screen.getByRole('button', { name: 'Repeat, Does not repeat' }));
    await user.press(screen.getByRole('radio', { name: 'Custom' }));
    await user.clear(screen.getByLabelText('Every'));
    await user.type(screen.getByLabelText('Every'), '3');
    await user.press(screen.getByRole('checkbox', { name: 'Skip weekends' }));

    expect(await screen.findByText('All changes saved')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Back to tasks' }));

    expect(
      await screen.findByLabelText('Repeats every 3 days, skipping weekends')
    ).toBeOnTheScreen();
    expect(taskApi.tasks.map(saved => saved.repeat)).toEqual([
      {
        type: 'dueDates',
        rule: { frequency: 'daily', interval: 3, skipWeekends: true },
        ends: { type: 'never' },
      },
    ]);
  });

  it('offers the 31st, the last Thursday, and the last day for a monthly repeat due Thursday December 31', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      status: 'ready' as const,
      due: { date: '2026-12-31', time: null },
      repeat: null,
      title: 'Send invoice',
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Send invoice',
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
    await user.press(screen.getByRole('button', { name: 'Unit, Day' }));
    await user.press(screen.getByRole('radio', { name: 'Month' }));
    await user.press(screen.getByRole('button', { name: 'On, On the 31st' }));

    expect(screen.getAllByRole('radio')).toHaveLength(3);
    expect(screen.getByRole('radio', { name: 'On the 31st' })).toBeOnTheScreen();
    expect(screen.getByRole('radio', { name: 'On the last Thursday' })).toBeOnTheScreen();
    await user.press(screen.getByRole('radio', { name: 'On the last day' }));

    expect(await screen.findByText('All changes saved')).toBeOnTheScreen();
    expect(taskApi.tasks.map(saved => saved.repeat)).toEqual([
      {
        type: 'dueDates',
        rule: { frequency: 'monthly', interval: 1, on: { type: 'lastDay' } },
        ends: { type: 'never' },
      },
    ]);
  });

  it('saves a custom weekly repeat on Monday, Wednesday, and Friday', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      status: 'ready' as const,
      due: { date: '2026-12-14', time: null },
      repeat: null,
      title: 'Push-ups',
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Push-ups',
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
    await user.press(screen.getByRole('button', { name: 'Unit, Day' }));
    await user.press(screen.getByRole('radio', { name: 'Week' }));
    await user.press(screen.getByRole('checkbox', { name: 'Friday' }));
    await user.press(screen.getByRole('checkbox', { name: 'Wednesday' }));

    expect(await screen.findByText('All changes saved')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Back to tasks' }));

    expect(
      await screen.findByLabelText('Repeats weekly on Monday, Wednesday, and Friday')
    ).toBeOnTheScreen();
  });

  it('keeps a typed interval and asks for a due date when a repeat has none', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      status: 'ready' as const,
      due: null,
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

    await user.press(await screen.findByRole('button', { name: 'Open the date picker' }));
    await user.press(screen.getByRole('button', { name: 'Repeat, Does not repeat' }));
    await user.press(screen.getByRole('radio', { name: 'Custom' }));
    await user.clear(screen.getByLabelText('Every'));
    await user.type(screen.getByLabelText('Every'), '7');

    expect(screen.getByLabelText('Every')).toHaveDisplayValue('7');
    await user.press(screen.getByRole('button', { name: 'Close the date picker' }));
    expect(await screen.findByText('Enter a due date for this repeat.')).toBeOnTheScreen();
    expect(taskApi.savedRequests).toEqual([]);
  });

  it('closes the Unit choices with the close button and keeps Day', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      status: 'ready' as const,
      due: { date: '2026-12-31', time: null },
      repeat: null,
      title: 'Quarterly invoice',
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Quarterly invoice',
          estimateSeconds: 300,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    await openTasks(createAppClientsFake({ taskApi: new TaskApiFake([task]) }), '/tasks/a');
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: 'Open the date picker' }));
    await user.press(screen.getByRole('button', { name: 'Repeat, Does not repeat' }));
    await user.press(screen.getByRole('radio', { name: 'Custom' }));
    await user.press(screen.getByRole('button', { name: 'Unit, Day' }));
    await user.press(screen.getByRole('button', { name: 'Close' }));

    expect(screen.queryByRole('radio', { name: 'Month' })).not.toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Unit, Day' })).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Cancel' })).not.toBeOnTheScreen();
  });
});
