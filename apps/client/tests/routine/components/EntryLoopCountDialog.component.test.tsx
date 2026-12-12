import { userEvent } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { RoutineApiFake } from '../../_fakes/routine/routine-api.fake';
import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openRoutines } from '../../_fixtures/routine/routine-routes';

describe('entry loop count dialog', () => {
  it('loops Circuit routine 3 times, triples the routine estimate, and saves the loop count', async () => {
    const pushUps = {
      id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
      createdAt: '2026-12-10T10:00:00.000Z',
      title: 'Push-ups',
      status: 'ready' as const,
      priority: 'none' as const,
      steps: [
        {
          id: '1a2b3c4d-5e6f-4a1b-8c2d-3e4f5a6b7c8d',
          title: '10 push-ups',
          estimateSeconds: 120,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    const circuit = {
      id: '9b3e4f50-6d7c-4e8f-a0b1-2c3d4e5f6071',
      createdAt: '2026-12-10T10:00:00.000Z',
      name: 'Circuit routine',
      entries: [{ id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11', loopCount: 1, task: pushUps }],
    };
    const workout = {
      id: 'workout',
      createdAt: '2026-12-10T10:00:00.000Z',
      name: 'Workout routine',
      entries: [{ id: '6e9d7c1f-9e4b-4b54-9e3f-1b2a5a8bad22', loopCount: 1, routine: circuit }],
    };
    const routineApi = new RoutineApiFake([workout, circuit], [pushUps]);
    const taskApi = new TaskApiFake([pushUps]);
    await openRoutines(createAppClientsFake({ routineApi, taskApi }), '/routines/workout');
    const user = userEvent.setup();
    await screen.findByDisplayValue('Workout routine');

    expect(screen.getByText('1 task · 2 min')).toBeOnTheScreen();

    await user.press(
      screen.getByRole('button', { name: 'Change the loop count of Circuit routine, 1 loop' })
    );
    await user.press(screen.getByRole('button', { name: '3' }));

    expect(screen.getByLabelText('Loops')).toHaveDisplayValue('3');

    await user.press(screen.getByRole('button', { name: 'OK' }));

    expect(screen.getByText('1 task · 6 min')).toBeOnTheScreen();
    expect(screen.getByText('× 3')).toBeOnTheScreen();
    expect(screen.getByText('Unsaved changes')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Save' }));

    expect(routineApi.savedRequests).toEqual([
      {
        id: 'workout',
        name: 'Workout routine',
        entries: [
          {
            id: '6e9d7c1f-9e4b-4b54-9e3f-1b2a5a8bad22',
            loopCount: 3,
            routineId: '9b3e4f50-6d7c-4e8f-a0b1-2c3d4e5f6071',
          },
        ],
      },
    ]);
  });

  it('refuses an empty loop count and keeps the loop count after Cancel', async () => {
    const pushUps = {
      id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
      createdAt: '2026-12-10T10:00:00.000Z',
      title: 'Push-ups',
      status: 'ready' as const,
      priority: 'none' as const,
      steps: [
        {
          id: '1a2b3c4d-5e6f-4a1b-8c2d-3e4f5a6b7c8d',
          title: '10 push-ups',
          estimateSeconds: 120,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    const circuit = {
      id: 'circuit',
      createdAt: '2026-12-10T10:00:00.000Z',
      name: 'Circuit routine',
      entries: [{ id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11', loopCount: 2, task: pushUps }],
    };
    const routineApi = new RoutineApiFake([circuit], [pushUps]);
    const taskApi = new TaskApiFake([pushUps]);
    await openRoutines(createAppClientsFake({ routineApi, taskApi }), '/routines/circuit');
    const user = userEvent.setup();
    await screen.findByDisplayValue('Circuit routine');

    await user.press(
      screen.getByRole('button', { name: 'Change the loop count of Push-ups, 2 loops' })
    );
    await user.press(screen.getByRole('button', { name: '0' }));
    await user.press(screen.getByRole('button', { name: 'OK' }));

    expect(screen.getByRole('alert')).toHaveTextContent('Enter at least 1 loop.');
    expect(screen.getByLabelText('Loops')).toHaveDisplayValue('');

    await user.press(screen.getByRole('button', { name: 'Cancel' }));

    expect(screen.getByText('1 task · 4 min')).toBeOnTheScreen();
    expect(screen.getByText('× 2')).toBeOnTheScreen();
  });
});
