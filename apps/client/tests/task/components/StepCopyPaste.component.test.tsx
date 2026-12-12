import { userEvent } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openTasks } from '../../_fixtures/task/task-routes';

describe('copying and pasting steps', () => {
  it('selects two steps, copies them, pastes them after another step, and saves them as new steps', async () => {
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
          id: '8a2d3e4f-5c6b-4d7e-9fa0-1b2c3d4e5f60',
          title: 'Counters',
          estimateSeconds: 300,
          loopCount: 1,
          status: 'ready' as const,
          timeSpentSeconds: null,
          groupId: null,
        },
        {
          id: '9b3e4f50-6d7c-4e8f-a0b1-2c3d4e5f6071',
          title: 'Floor',
          estimateSeconds: 900,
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

    expect(screen.queryByRole('button', { name: 'Paste after Counters' })).toBeNull();

    await user.press(screen.getByRole('checkbox', { name: 'Select Floor' }));
    await user.press(screen.getByRole('checkbox', { name: 'Select Dishes' }));

    expect(screen.getByRole('checkbox', { name: 'Select Floor' })).toBeChecked();

    await user.press(screen.getByRole('button', { name: 'Copy 2 steps' }));

    expect(screen.getByText('2 steps copied')).toBeOnTheScreen();
    expect(screen.getByRole('checkbox', { name: 'Select Floor' })).not.toBeChecked();

    await user.press(screen.getByRole('button', { name: 'Paste after Counters' }));

    expect(screen.getByLabelText('Step 1')).toHaveDisplayValue('Dishes');
    expect(screen.getByLabelText('Step 2')).toHaveDisplayValue('Counters');
    expect(screen.getByLabelText('Step 3')).toHaveDisplayValue('Dishes');
    expect(screen.getByLabelText('Step 4')).toHaveDisplayValue('Floor');
    expect(screen.getByLabelText('Step 5')).toHaveDisplayValue('Floor');
    expect(screen.getByText('5 steps · 55 min')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Save' }));

    expect(taskApi.savedRequests[0]?.steps).toEqual([
      {
        id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
        title: 'Dishes',
        estimateSeconds: 600,
        loopCount: 1,
      },
      {
        id: '8a2d3e4f-5c6b-4d7e-9fa0-1b2c3d4e5f60',
        title: 'Counters',
        estimateSeconds: 300,
        loopCount: 1,
      },
      { title: 'Dishes', estimateSeconds: 600, loopCount: 1 },
      { title: 'Floor', estimateSeconds: 900, loopCount: 1 },
      {
        id: '9b3e4f50-6d7c-4e8f-a0b1-2c3d4e5f6071',
        title: 'Floor',
        estimateSeconds: 900,
        loopCount: 1,
      },
    ]);
  });
});
