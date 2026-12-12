import { userEvent } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openTasks } from '../../_fixtures/task/task-routes';

describe('step loop count dialog', () => {
  it('loops 10 push-ups 3 times, triples the task estimate, and saves the loop count', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      priority: 'none' as const,
      status: 'ready' as const,
      title: 'Workout',
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: '10 push-ups',
          estimateSeconds: 120,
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
    await screen.findByDisplayValue('10 push-ups');

    expect(screen.getByText('1 step · 2 min')).toBeOnTheScreen();

    await user.press(
      screen.getByRole('button', { name: 'Change the loop count of 10 push-ups, 1 loop' })
    );
    await user.press(screen.getByRole('button', { name: '3' }));

    expect(screen.getByLabelText('Loops')).toHaveDisplayValue('3');

    await user.press(screen.getByRole('button', { name: 'OK' }));

    expect(screen.getByText('1 step · 6 min')).toBeOnTheScreen();
    expect(screen.getByText('× 3')).toBeOnTheScreen();
    expect(
      screen.getByRole('button', { name: 'Change the length of 10 push-ups, 2 min' })
    ).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Save' }));

    expect(taskApi.savedRequests[0]?.steps).toEqual([
      {
        id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
        title: '10 push-ups',
        estimateSeconds: 120,
        loopCount: 3,
      },
    ]);
  });

  it('refuses an empty loop count and keeps the loop count after Cancel', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      priority: 'none' as const,
      status: 'ready' as const,
      title: 'Workout',
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: '10 push-ups',
          estimateSeconds: 120,
          loopCount: 3,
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
    await screen.findByDisplayValue('10 push-ups');

    await user.press(
      screen.getByRole('button', { name: 'Change the loop count of 10 push-ups, 3 loops' })
    );
    await user.press(screen.getByRole('button', { name: '0' }));
    await user.press(screen.getByRole('button', { name: 'OK' }));

    expect(screen.getByRole('alert')).toHaveTextContent('Enter at least 1 loop.');
    expect(screen.getByLabelText('Loops')).toHaveDisplayValue('');

    await user.press(screen.getByRole('button', { name: 'Cancel' }));

    expect(screen.getByText('1 step · 6 min')).toBeOnTheScreen();
    expect(screen.getByText('× 3')).toBeOnTheScreen();
  });

  it('pastes a copied looped step with its loop count', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      priority: 'none' as const,
      status: 'ready' as const,
      title: 'Workout',
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: '10 push-ups',
          estimateSeconds: 120,
          loopCount: 3,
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
    await screen.findByDisplayValue('10 push-ups');

    await user.press(screen.getByRole('checkbox', { name: 'Select 10 push-ups' }));
    await user.press(screen.getByRole('button', { name: 'Copy 1 step' }));
    await user.press(screen.getByRole('button', { name: 'Paste after 10 push-ups' }));

    expect(screen.getByText('2 steps · 12 min')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Save' }));

    expect(taskApi.savedRequests[0]?.steps).toEqual([
      {
        id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
        title: '10 push-ups',
        estimateSeconds: 120,
        loopCount: 3,
      },
      { title: '10 push-ups', estimateSeconds: 120, loopCount: 3 },
    ]);
  });
});
