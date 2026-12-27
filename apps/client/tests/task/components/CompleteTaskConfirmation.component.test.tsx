import { userEvent } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { toCleanKitchen } from '../../_fixtures/task/clean-kitchen';
import { openTasks } from '../../_fixtures/task/task-routes';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('completing a task from the status menu', () => {
  it('asks first, then completes every open step at its estimate and shows the task Done', async () => {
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
      title: 'Clean kitchen',
      groups: [],
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Dishes',
          estimateSeconds: 600,
          loopCount: 1,
          waitForDone: false,
          groupId: null,
          status: 'done' as const,
          timeSpentSeconds: 720,
          finishedRounds: 0,
          finishedLoops: 0,
        },
        {
          id: '8a2d3e4f-5c6b-4d7e-9fa0-1b2c3d4e5f60',
          title: 'Counters',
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

    await user.press(await screen.findByRole('button', { name: 'Status, Ready' }));
    await user.press(screen.getByRole('menuitem', { name: 'Done' }));

    expect(screen.getByText('Complete this task?')).toBeOnTheScreen();
    expect(taskApi.completedTasks).toEqual([]);

    await user.press(screen.getByRole('button', { name: 'Complete all steps' }));

    expect(await screen.findByRole('button', { name: 'Status, Done' })).toBeOnTheScreen();
    expect(screen.getByRole('checkbox', { name: 'Counters done' })).toBeOnTheScreen();
    expect(taskApi.tasks[0]?.steps.map(step => [step.status, step.timeSpentSeconds])).toEqual([
      ['done', 720],
      ['done', 300],
    ]);
  });

  it('completes the task and keeps Counters open, undoes that, and redoes it', async () => {
    const task = toCleanKitchen({ dishes: 'done', counters: 'ready' });
    const taskApi = new TaskApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await user.press(await screen.findByRole('button', { name: 'Status, Ready' }));
    await user.press(screen.getByRole('menuitem', { name: 'Done' }));
    await user.press(screen.getByRole('button', { name: 'Complete task' }));

    expect(await screen.findByRole('button', { name: 'Status, Done' })).toBeOnTheScreen();
    expect(screen.getByRole('checkbox', { name: 'Dishes done' })).toBeOnTheScreen();
    expect(screen.getByRole('checkbox', { name: 'Mark Counters done' })).toBeDisabled();
    expect(taskApi.tasks[0]?.steps.map(step => [step.status, step.timeSpentSeconds])).toEqual([
      ['done', 720],
      ['ready', null],
    ]);

    await user.press(screen.getByRole('button', { name: 'Undo' }));

    expect(await screen.findByRole('button', { name: 'Status, Ready' })).toBeOnTheScreen();
    expect(screen.getByRole('checkbox', { name: 'Dishes done' })).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Redo' }));

    expect(await screen.findByRole('button', { name: 'Status, Done' })).toBeOnTheScreen();
    expect(screen.getByRole('checkbox', { name: 'Mark Counters done' })).toBeOnTheScreen();
  });

  it('leaves the task as it was when the user cancels or closes the question', async () => {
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
      title: 'Clean kitchen',
      groups: [],
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Dishes',
          estimateSeconds: 600,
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

    await user.press(await screen.findByRole('button', { name: 'Status, Ready' }));
    await user.press(screen.getByRole('menuitem', { name: 'Done' }));
    await user.press(screen.getByRole('button', { name: 'Cancel' }));
    await user.press(screen.getByRole('button', { name: 'Status, Ready' }));
    await user.press(screen.getByRole('menuitem', { name: 'Done' }));
    await user.press(screen.getByRole('button', { name: 'Close' }));

    expect(screen.queryByText('Complete this task?')).toBeNull();
    expect(screen.getByRole('button', { name: 'Status, Ready' })).toBeOnTheScreen();
    expect(taskApi.completedTasks).toEqual([]);
  });
});
