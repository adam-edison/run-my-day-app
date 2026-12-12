import { userEvent } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openTasks } from '../../_fixtures/task/task-routes';

describe('step length dialog', () => {
  it('fills 1, 3, and 0 from the right and saves 1 minute 30 seconds', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      priority: 'none' as const,
      status: 'ready' as const,
      title: 'Clean kitchen',
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Dishes',
          estimateSeconds: 600,
          loopCount: 1,
          status: 'ready' as const,
          timeSpentSeconds: null,
          groupId: null,
        },
      ],
      groups: [],
    };
    const taskApi = new TaskApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup();
    await screen.findByDisplayValue('Dishes');

    await user.press(screen.getByRole('button', { name: 'Change the length of Dishes, 10 min' }));

    expect(screen.getByLabelText('Length')).toHaveDisplayValue('00h 00m 00s');

    await user.press(screen.getByRole('button', { name: '1' }));
    await user.press(screen.getByRole('button', { name: '3' }));
    await user.press(screen.getByRole('button', { name: '0' }));

    expect(screen.getByLabelText('Length')).toHaveDisplayValue('00h 01m 30s');

    await user.press(screen.getByRole('button', { name: 'OK' }));

    expect(screen.getByText('1 step · 1 min 30 s')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Save' }));

    expect(taskApi.savedRequests[0]?.steps).toEqual([
      {
        id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
        title: 'Dishes',
        estimateSeconds: 90,
        loopCount: 1,
      },
    ]);
  });

  it('removes the last digit and refuses a zero length', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      priority: 'none' as const,
      status: 'ready' as const,
      title: 'Clean kitchen',
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Dishes',
          estimateSeconds: 600,
          loopCount: 1,
          status: 'ready' as const,
          timeSpentSeconds: null,
          groupId: null,
        },
      ],
      groups: [],
    };
    const taskApi = new TaskApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup();
    await screen.findByDisplayValue('Dishes');

    await user.press(screen.getByRole('button', { name: 'Change the length of Dishes, 10 min' }));
    await user.press(screen.getByRole('button', { name: '5' }));
    await user.press(screen.getByRole('button', { name: 'Delete the last digit' }));
    await user.press(screen.getByRole('button', { name: 'OK' }));

    expect(screen.getByRole('alert')).toHaveTextContent('Enter at least 1 second.');
    expect(screen.getByLabelText('Length')).toHaveDisplayValue('00h 00m 00s');

    await user.press(screen.getByRole('button', { name: 'Cancel' }));

    expect(screen.getByText('1 step · 10 min')).toBeOnTheScreen();
  });
});
