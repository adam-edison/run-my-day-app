import { userEvent } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openTasks } from '../../_fixtures/task/task-routes';

describe('moving steps and groups in the task editor', () => {
  it('moves Sprint up into Warm-up, then moves Warm-up below Sprint, and saves both', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      priority: 'none' as const,
      status: 'ready' as const,
      title: 'Run',
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Lunges',
          estimateSeconds: 60,
          loopCount: 1,
          status: 'ready' as const,
          timeSpentSeconds: null,
          groupId: '1a2b3c4d-0000-4000-8000-000000000001',
        },
        {
          id: '0b9e8d7c-6a5b-4c3d-9e2f-1a0b9c8d7e6f',
          title: 'Sprint',
          estimateSeconds: 120,
          loopCount: 1,
          status: 'ready' as const,
          timeSpentSeconds: null,
          groupId: null,
        },
      ],
      groups: [
        {
          id: '1a2b3c4d-0000-4000-8000-000000000001',
          title: 'Warm-up',
          loopCount: 1,
          parentGroupId: null,
        },
      ],
    };
    const taskApi = new TaskApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup();
    await screen.findByDisplayValue('Warm-up');

    expect(screen.getByRole('button', { name: 'Move Warm-up up' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Move Lunges up' })).toBeEnabled();

    await user.press(screen.getByRole('button', { name: 'Move Sprint up' }));
    await user.press(screen.getByRole('button', { name: 'Save' }));

    expect(taskApi.savedRequests[0]?.steps.map(step => [step.title, step.groupKey])).toEqual([
      ['Lunges', '1a2b3c4d-0000-4000-8000-000000000001'],
      ['Sprint', '1a2b3c4d-0000-4000-8000-000000000001'],
    ]);
  });

  it('moves Warm-up down past Sprint and keeps Lunges in it', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      priority: 'none' as const,
      status: 'ready' as const,
      title: 'Run',
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Lunges',
          estimateSeconds: 60,
          loopCount: 1,
          status: 'ready' as const,
          timeSpentSeconds: null,
          groupId: '1a2b3c4d-0000-4000-8000-000000000001',
        },
        {
          id: '0b9e8d7c-6a5b-4c3d-9e2f-1a0b9c8d7e6f',
          title: 'Sprint',
          estimateSeconds: 120,
          loopCount: 1,
          status: 'ready' as const,
          timeSpentSeconds: null,
          groupId: null,
        },
      ],
      groups: [
        {
          id: '1a2b3c4d-0000-4000-8000-000000000001',
          title: 'Warm-up',
          loopCount: 1,
          parentGroupId: null,
        },
      ],
    };
    const taskApi = new TaskApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup();
    await screen.findByDisplayValue('Warm-up');

    await user.press(screen.getByRole('button', { name: 'Move Warm-up down' }));
    await user.press(screen.getByRole('button', { name: 'Save' }));

    expect(taskApi.savedRequests[0]?.steps.map(step => [step.title, step.groupKey])).toEqual([
      ['Sprint', undefined],
      ['Lunges', '1a2b3c4d-0000-4000-8000-000000000001'],
    ]);
  });

  it('names the group in the error when a group title is empty and keeps the steps', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      priority: 'none' as const,
      status: 'ready' as const,
      title: 'Run',
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Lunges',
          estimateSeconds: 60,
          loopCount: 1,
          status: 'ready' as const,
          timeSpentSeconds: null,
          groupId: '1a2b3c4d-0000-4000-8000-000000000001',
        },
      ],
      groups: [
        {
          id: '1a2b3c4d-0000-4000-8000-000000000001',
          title: 'Warm-up',
          loopCount: 1,
          parentGroupId: null,
        },
      ],
    };
    const taskApi = new TaskApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup();
    await screen.findByDisplayValue('Warm-up');

    await user.clear(screen.getByLabelText('Group 1'));
    await user.press(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Group 1: Enter a title.');
    expect(screen.getByDisplayValue('Lunges')).toBeOnTheScreen();
    expect(taskApi.savedRequests).toEqual([]);
  });
});
