import { userEvent } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openTasks } from '../../_fixtures/task/task-routes';

describe('repeat presets in the date picker', () => {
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

    await user.press(await screen.findByRole('button', { name: 'Open the date picker' }));
    await user.press(screen.getByRole('button', { name: 'Repeat, Does not repeat' }));
    await user.press(screen.getByRole('radio', { name: 'Weekly on Tuesday' }));

    expect(await screen.findByText('All changes saved')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Repeat, Weekly on Tuesday' })).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Back to tasks' }));

    expect(await screen.findByLabelText('Repeats weekly on Tuesday')).toBeOnTheScreen();
    expect(screen.getByText('weekly on Tuesday ·')).toBeOnTheScreen();
    expect(taskApi.tasks.map(saved => saved.repeat)).toEqual([
      {
        type: 'dueDates',
        rule: { frequency: 'weekly', interval: 1, days: ['tuesday'] },
        ends: { type: 'never' },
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

    await user.press(await screen.findByRole('button', { name: 'Open the date picker' }));
    await user.press(screen.getByRole('button', { name: 'Repeat, Does not repeat' }));

    expect(screen.getByRole('radio', { name: 'Daily' })).toBeOnTheScreen();
    expect(screen.getByRole('radio', { name: 'Every weekday' })).toBeOnTheScreen();
    expect(screen.getByRole('radio', { name: 'Monthly on the 15th' })).toBeOnTheScreen();
    expect(screen.getByRole('radio', { name: 'Yearly on December 15' })).toBeOnTheScreen();
  });

  it('saves a repeat every 7 days by completion date and shows it in the list', async () => {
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

    await user.press(await screen.findByRole('button', { name: 'Open the date picker' }));
    await user.press(screen.getByRole('button', { name: 'Repeat, Does not repeat' }));
    await user.press(screen.getByRole('radio', { name: 'Custom' }));
    await user.press(screen.getByRole('button', { name: 'Repeat by, By due dates' }));
    await user.press(screen.getByRole('radio', { name: 'By completion date' }));
    await user.clear(screen.getByLabelText('Every'));
    await user.type(screen.getByLabelText('Every'), '7');

    expect(await screen.findByText('All changes saved')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Back to tasks' }));

    expect(await screen.findByLabelText('Repeats 7 days after completion')).toBeOnTheScreen();
    expect(taskApi.tasks.map(saved => saved.repeat)).toEqual([
      { type: 'completionDate', interval: 7, unit: 'days', ends: { type: 'never' } },
    ]);
  });

  it('shows the repeat text of a saved repeat by completion date, and explains Repeat by in its choices', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      status: 'ready' as const,
      due: { date: '2026-12-15', time: null },
      repeat: {
        type: 'completionDate' as const,
        interval: 7,
        unit: 'days' as const,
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
    const user = userEvent.setup();

    expect(await screen.findByText('Repeats: 7 days after completion')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Open the date picker' }));
    await user.press(screen.getByRole('button', { name: 'Repeat, Custom' }));
    await user.press(screen.getByRole('radio', { name: 'Custom' }));
    await user.press(screen.getByRole('button', { name: 'Repeat by, By completion date' }));

    expect(
      screen.getByText('Due dates keep the rhythm. Completion date keeps the gap.')
    ).toBeOnTheScreen();
  });

  it('removes a saved repeat with the remove button', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      status: 'ready' as const,
      due: { date: '2026-12-15', time: null },
      repeat: {
        type: 'dueDates' as const,
        rule: { frequency: 'daily' as const, interval: 1, skipWeekends: false },
        ends: { type: 'never' as const },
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
    await user.press(screen.getByRole('button', { name: 'Remove the repeat' }));

    expect(await screen.findByText('All changes saved')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Repeat, Does not repeat' })).toBeOnTheScreen();
    expect(taskApi.tasks.map(saved => saved.repeat)).toEqual([null]);
  });
});
