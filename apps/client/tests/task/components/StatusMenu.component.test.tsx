import { userEvent } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openTasks } from '../../_fixtures/task/task-routes';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('task status choice', () => {
  it('opens a menu of every status, and saves Started as the chosen status', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      completionCount: 0,
      status: 'ready' as const,
      priority: 'none' as const,
      notes: '',
      due: null,
      repeat: null,
      title: 'Paint the bedroom',
      groups: [],
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Paint the bedroom',
          estimateSeconds: 300,
          loopCount: 1,
          waitForDone: false,
          groupId: null,
          status: 'ready' as const,
          timeSpentSeconds: null,
          finishedRounds: 0,
          finishedLoops: 0,
        },
      ],
    };
    const taskApi = new TaskApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await screen.findByLabelText('Title');

    await user.press(screen.getByRole('button', { name: 'Status, Ready' }));

    expect(screen.getAllByRole('menuitem').map(item => item.props.accessibilityLabel)).toEqual([
      'Ready',
      'Started',
      'Done',
      'Canceled',
      'Archived',
    ]);
    expect(screen.getByRole('menuitem', { name: 'Started' })).toBeEnabled();
    expect(screen.getByRole('menuitem', { name: 'Canceled' })).toBeEnabled();
    expect(screen.getByRole('menuitem', { name: 'Done' })).toBeEnabled();

    await user.press(screen.getByRole('menuitem', { name: 'Started' }));

    expect(screen.queryByRole('menuitem', { name: 'Started' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Status, Started' })).toBeOnTheScreen();
    expect(await screen.findByText('All changes saved')).toBeOnTheScreen();
    expect(taskApi.savedRequests.map(request => request.status)).toEqual(['started']);
    expect(taskApi.tasks.map(saved => saved.status)).toEqual(['started']);
  });
});
