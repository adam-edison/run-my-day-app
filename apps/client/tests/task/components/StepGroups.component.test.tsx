import { userEvent } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openTasks } from '../../_fixtures/task/task-routes';

describe('step groups in the task editor', () => {
  it('groups Work and Rest, names the group Round, and saves both steps in it', async () => {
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
          groupId: null,
        },
        {
          id: '0b9e8d7c-6a5b-4c3d-9e2f-1a0b9c8d7e6f',
          title: 'Rest',
          estimateSeconds: 10,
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
    await screen.findByDisplayValue('Work');

    await user.press(screen.getByRole('checkbox', { name: 'Select Work' }));
    await user.press(screen.getByRole('checkbox', { name: 'Select Rest' }));
    await user.press(screen.getByRole('button', { name: 'Group 2 steps' }));
    const groupTitle = screen.getByLabelText('Group 1');

    expect(groupTitle).toHaveDisplayValue('Group 1');
    expect(screen.queryByRole('button', { name: 'Group 2 steps' })).toBeNull();

    await user.clear(groupTitle);
    await user.type(groupTitle, 'Round');
    await user.press(screen.getByRole('button', { name: 'Save' }));

    expect(taskApi.savedRequests[0]?.groups).toEqual([
      { key: 'new-group-1', title: 'Round', loopCount: 1, parentKey: null },
    ]);
    expect(taskApi.savedRequests[0]?.steps.map(step => step.groupKey)).toEqual([
      'new-group-1',
      'new-group-1',
    ]);
  });

  it('nests Round inside a new group with Set break and saves Round with its parent', async () => {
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
          title: 'Set break',
          estimateSeconds: 60,
          loopCount: 1,
          status: 'ready' as const,
          timeSpentSeconds: null,
          groupId: null,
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

    expect(screen.getByText('2 steps · 3 min 40 s')).toBeOnTheScreen();

    await user.press(screen.getByRole('checkbox', { name: 'Select Work' }));
    await user.press(screen.getByRole('checkbox', { name: 'Select Set break' }));
    await user.press(screen.getByRole('button', { name: 'Group 2 steps' }));

    expect(screen.getByLabelText('Group 1')).toHaveDisplayValue('Group 2');
    expect(screen.getByLabelText('Group 2')).toHaveDisplayValue('Round');

    await user.press(screen.getByRole('button', { name: 'Save' }));

    expect(taskApi.savedRequests[0]?.groups).toEqual([
      { key: 'new-group-1', title: 'Group 2', loopCount: 1, parentKey: null },
      {
        id: '1a2b3c4d-0000-4000-8000-000000000002',
        key: '1a2b3c4d-0000-4000-8000-000000000002',
        title: 'Round',
        loopCount: 8,
        parentKey: 'new-group-1',
      },
    ]);
    expect(taskApi.savedRequests[0]?.steps.map(step => step.groupKey)).toEqual([
      '1a2b3c4d-0000-4000-8000-000000000002',
      'new-group-1',
    ]);
  });
});
