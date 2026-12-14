import { userEvent } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openTasks } from '../../_fixtures/task/task-routes';

describe('the time picker clock in the task editor', () => {
  it('saves 17:15 after choosing hour 17 and minute 15 on the clock and pressing Set time', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      status: 'ready' as const,
      due: { date: '2026-12-15', time: null },
      repeat: null,
      title: 'Submit form',
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Submit form',
          estimateSeconds: 300,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    const taskApi = new TaskApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: 'Open the time picker' }));
    await user.press(screen.getByRole('radio', { name: '17' }));
    expect(screen.getByLabelText('Time')).toHaveDisplayValue('17:00');
    await user.press(screen.getByRole('radio', { name: '15' }));
    expect(screen.getByLabelText('Time')).toHaveDisplayValue('17:15');
    await user.press(screen.getByRole('button', { name: 'Set time' }));

    expect(await screen.findByText('All changes saved')).toBeOnTheScreen();
    expect(screen.getByLabelText('Due time')).toHaveDisplayValue('17:15');
    expect(screen.queryByRole('button', { name: 'Close the time picker' })).not.toBeOnTheScreen();
    expect(taskApi.tasks.map(saved => saved.due)).toEqual([{ date: '2026-12-15', time: '17:15' }]);
  });

  it('saves 09:00 after choosing hour 09 and pressing Set time', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      status: 'ready' as const,
      due: { date: '2026-12-15', time: null },
      repeat: null,
      title: 'Submit form',
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Submit form',
          estimateSeconds: 300,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    const taskApi = new TaskApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: 'Open the time picker' }));
    await user.press(screen.getByRole('radio', { name: '09' }));
    await user.press(screen.getByRole('button', { name: 'Set time' }));

    expect(await screen.findByText('All changes saved')).toBeOnTheScreen();
    expect(screen.getByLabelText('Due time')).toHaveDisplayValue('09:00');
    expect(taskApi.tasks.map(saved => saved.due)).toEqual([{ date: '2026-12-15', time: '09:00' }]);
  });

  it('goes back from the minutes to the hours and changes 17:00 to 08:00', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      status: 'ready' as const,
      due: { date: '2026-12-15', time: '17:00' },
      repeat: null,
      title: 'Submit form',
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Submit form',
          estimateSeconds: 300,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    const taskApi = new TaskApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: 'Open the time picker' }));
    await user.press(screen.getByRole('button', { name: 'Choose the minute' }));
    expect(screen.getByRole('radio', { name: '00', checked: true })).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Choose the hour' }));
    await user.press(screen.getByRole('radio', { name: '08' }));
    await user.press(screen.getByRole('button', { name: 'Set time' }));

    expect(await screen.findByText('All changes saved')).toBeOnTheScreen();
    expect(screen.getByLabelText('Due time')).toHaveDisplayValue('08:00');
  });

  it('keeps 17:00 when the time picker closes with its X after choosing hour 08', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      status: 'ready' as const,
      due: { date: '2026-12-15', time: '17:00' },
      repeat: null,
      title: 'Submit form',
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Submit form',
          estimateSeconds: 300,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    const taskApi = new TaskApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: 'Open the time picker' }));
    await user.press(screen.getByRole('radio', { name: '08' }));
    await user.press(screen.getByRole('button', { name: 'Close the time picker' }));

    expect(screen.getByLabelText('Due time')).toHaveDisplayValue('17:00');
    expect(taskApi.savedRequests).toEqual([]);
  });
});
