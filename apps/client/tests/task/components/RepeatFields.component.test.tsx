import { userEvent } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openTasks } from '../../_fixtures/task/task-routes';

describe('repeat settings in the task editor', () => {
  it('saves the Weekly preset by completion date and shows a repeat mark in the list', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      priority: 'none' as const,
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
    await user.press(screen.getByRole('radio', { name: 'Weekly' }));
    await user.press(screen.getByRole('button', { name: 'Repeat by, Due date' }));
    await user.press(screen.getByRole('radio', { name: 'Completion date' }));
    await user.press(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByLabelText('Repeats Weekly · by completion date')).toBeOnTheScreen();
    expect(taskApi.savedRequests.map(request => request.repeat)).toEqual([
      {
        type: 'rule',
        rule: { frequency: 'weekly', interval: 1, days: [] },
        basis: 'completionDate',
        ifMissed: 'stayOverdue',
        ends: { type: 'never' },
      },
    ]);
  });

  it('explains the Repeats and Repeat by settings next to them', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      priority: 'none' as const,
      status: 'ready' as const,
      due: { date: '2026-12-15', time: null },
      repeat: {
        type: 'rule' as const,
        rule: { frequency: 'daily' as const, interval: 1 },
        basis: 'dueDate' as const,
        ifMissed: 'stayOverdue' as const,
        ends: { type: 'never' as const },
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
        'By due date keeps the rhythm: a late finish shortens the gap before the next one. ' +
          'By completion date keeps the gap: a late finish moves everything later.'
      )
    ).toBeOnTheScreen();
  });

  it('saves a custom repeat on the last weekday of every 3 months', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      priority: 'none' as const,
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
    const taskApi = new TaskApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: 'Repeats, Does not repeat' }));
    await user.press(screen.getByRole('radio', { name: 'Custom' }));
    await user.clear(screen.getByLabelText('Every'));
    await user.type(screen.getByLabelText('Every'), '3');
    await user.press(screen.getByRole('button', { name: 'Unit, Days' }));
    await user.press(screen.getByRole('radio', { name: 'Months' }));
    await user.press(screen.getByRole('button', { name: 'On, The same day of the month' }));
    await user.press(screen.getByRole('radio', { name: 'A set week and day' }));
    await user.press(screen.getByRole('button', { name: 'Which one, First' }));
    await user.press(screen.getByRole('radio', { name: 'Last' }));
    await user.press(screen.getByRole('button', { name: 'Day, Monday' }));
    await user.press(screen.getByRole('radio', { name: 'Weekday' }));
    await user.press(screen.getByRole('button', { name: 'Save' }));

    expect(
      await screen.findByLabelText('Repeats Every 3 months on the last weekday · by due date')
    ).toBeOnTheScreen();
    expect(taskApi.savedRequests.map(request => request.repeat)).toEqual([
      {
        type: 'rule' as const,
        rule: { frequency: 'monthly', interval: 3, on: { position: -1, day: 'weekday' } },
        basis: 'dueDate',
        ifMissed: 'stayOverdue',
        ends: { type: 'never' },
      },
    ]);
  });

  it('saves a custom weekly repeat on Monday, Wednesday, and Friday', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      priority: 'none' as const,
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

    await user.press(await screen.findByRole('button', { name: 'Repeats, Does not repeat' }));
    await user.press(screen.getByRole('radio', { name: 'Custom' }));
    await user.press(screen.getByRole('button', { name: 'Unit, Days' }));
    await user.press(screen.getByRole('radio', { name: 'Weeks' }));
    await user.press(screen.getByRole('checkbox', { name: 'Friday' }));
    await user.press(screen.getByRole('checkbox', { name: 'Monday' }));
    await user.press(screen.getByRole('checkbox', { name: 'Wednesday' }));
    await user.press(screen.getByRole('button', { name: 'Save' }));

    expect(
      await screen.findByLabelText('Repeats Weekly on Mon, Wed, Fri · by due date')
    ).toBeOnTheScreen();
    expect(taskApi.savedRequests.map(request => request.repeat)).toMatchObject([
      { rule: { frequency: 'weekly', interval: 1, days: ['monday', 'wednesday', 'friday'] } },
    ]);
  });

  it('keeps a typed interval and asks for a due date when a repeat has none', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      priority: 'none' as const,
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

    await user.press(await screen.findByRole('button', { name: 'Repeats, Does not repeat' }));
    await user.press(screen.getByRole('radio', { name: 'Custom' }));
    await user.clear(screen.getByLabelText('Every'));
    await user.type(screen.getByLabelText('Every'), '7');
    await user.press(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByText('Enter a due date for this repeat.')).toBeOnTheScreen();
    expect(screen.getByLabelText('Every')).toHaveDisplayValue('7');
    expect(taskApi.savedRequests).toEqual([]);
  });
});
