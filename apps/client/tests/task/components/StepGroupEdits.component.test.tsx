import { userEvent } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openTasks } from '../../_fixtures/task/task-routes';

describe('step groups in the task editor', () => {
  it('loops Round 8 times, multiplies its estimate, and saves the loop count', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      priority: 'none' as const,
      status: 'ready' as const,
      title: 'Tabata',
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Work',
          estimateSeconds: 20,
          loopCount: 1,
          status: 'ready' as const,
          timeSpentSeconds: null,
          groupId: '1a2b3c4d-0000-4000-8000-000000000002',
        },
        {
          id: '0b9e8d7c-6a5b-4c3d-9e2f-1a0b9c8d7e6f',
          title: 'Rest',
          estimateSeconds: 10,
          loopCount: 1,
          status: 'ready' as const,
          timeSpentSeconds: null,
          groupId: '1a2b3c4d-0000-4000-8000-000000000002',
        },
      ],
      groups: [
        {
          id: '1a2b3c4d-0000-4000-8000-000000000002',
          title: 'Round',
          loopCount: 1,
          parentGroupId: null,
        },
      ],
    };
    const taskApi = new TaskApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup();
    await screen.findByDisplayValue('Round');

    expect(screen.getByText('2 steps · 30 s')).toBeOnTheScreen();

    await user.press(
      screen.getByRole('button', { name: 'Change the loop count of Round, 1 loop' })
    );

    expect(screen.getByText('Group loops')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: '8' }));
    await user.press(screen.getByRole('button', { name: 'OK' }));

    expect(screen.getByText('2 steps · 4 min')).toBeOnTheScreen();
    expect(screen.getByText('× 8')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Save' }));

    expect(taskApi.savedRequests[0]?.groups).toEqual([
      {
        id: '1a2b3c4d-0000-4000-8000-000000000002',
        key: '1a2b3c4d-0000-4000-8000-000000000002',
        title: 'Round',
        loopCount: 8,
        parentKey: null,
      },
    ]);
  });

  it('ungroups Round and saves its steps with no group', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      priority: 'none' as const,
      status: 'ready' as const,
      title: 'Tabata',
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Work',
          estimateSeconds: 20,
          loopCount: 1,
          status: 'ready' as const,
          timeSpentSeconds: null,
          groupId: '1a2b3c4d-0000-4000-8000-000000000002',
        },
      ],
      groups: [
        {
          id: '1a2b3c4d-0000-4000-8000-000000000002',
          title: 'Round',
          loopCount: 8,
          parentGroupId: null,
        },
      ],
    };
    const taskApi = new TaskApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup();
    await screen.findByDisplayValue('Round');

    await user.press(screen.getByRole('button', { name: 'Ungroup Round' }));

    expect(screen.queryByDisplayValue('Round')).toBeNull();
    expect(screen.getByText('1 step · 20 s')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Save' }));

    expect(taskApi.savedRequests[0]?.groups).toEqual([]);
    expect(taskApi.savedRequests[0]?.steps).toEqual([
      {
        id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
        title: 'Work',
        estimateSeconds: 20,
        loopCount: 1,
      },
    ]);
  });

  it('keeps Group disabled for steps that are not next to each other and says why', async () => {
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
        {
          id: '0b9e8d7c-6a5b-4c3d-9e2f-1a0b9c8d7e6f',
          title: 'Counters',
          estimateSeconds: 300,
          loopCount: 1,
          status: 'ready' as const,
          timeSpentSeconds: null,
          groupId: null,
        },
        {
          id: '3c4d5e6f-7a8b-4c9d-8e0f-1a2b3c4d5e6f',
          title: 'Floor',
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

    await user.press(screen.getByRole('checkbox', { name: 'Select Dishes' }));
    await user.press(screen.getByRole('checkbox', { name: 'Select Floor' }));

    expect(screen.getByRole('button', { name: 'Group 2 steps' })).toBeDisabled();
    expect(
      screen.getByText(
        'To group steps, select steps next to each other. Include every step of a group or none.'
      )
    ).toBeOnTheScreen();
  });
});
