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

describe('undoing a completion in the task editor', () => {
  it('undoes a step marked done with Undo, and marks it done again with Redo', async () => {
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
      title: 'Buy stamps',
      groups: [],
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Buy stamps',
          estimateSeconds: 1200,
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

    await user.press(await screen.findByRole('checkbox', { name: 'Mark Buy stamps done' }));
    await user.press(screen.getByRole('button', { name: 'Mark done' }));
    await screen.findByRole('button', { name: 'Status, Done' });
    await user.press(screen.getByRole('button', { name: 'Undo' }));

    expect(await screen.findByRole('button', { name: 'Status, Ready' })).toBeOnTheScreen();
    expect(taskApi.tasks[0]?.steps[0]).toMatchObject({ status: 'ready', timeSpentSeconds: null });

    await user.press(screen.getByRole('button', { name: 'Redo' }));

    expect(await screen.findByRole('button', { name: 'Status, Done' })).toBeOnTheScreen();
    expect(taskApi.tasks[0]?.steps[0]).toMatchObject({ status: 'done', timeSpentSeconds: 1200 });
  });
});
