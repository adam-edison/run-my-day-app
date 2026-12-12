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
  it('unchecks the only done step, clears its time, and gives the task back its status', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      status: 'started' as const,
      due: null,
      title: 'Buy stamps',
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Buy stamps',
          estimateSeconds: 1200,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    const taskApi = new TaskApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await user.press(await screen.findByRole('checkbox', { name: 'Mark Buy stamps done' }));
    await user.press(screen.getByRole('button', { name: 'Mark done' }));
    await user.press(await screen.findByRole('checkbox', { name: 'Buy stamps done' }));

    expect(
      await screen.findByRole('checkbox', { name: 'Mark Buy stamps done', checked: false })
    ).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Status, Started' })).toBeOnTheScreen();
    expect(taskApi.tasks[0]?.steps[0]).toMatchObject({ status: 'ready', timeSpentSeconds: null });
  });

  it('reopens the steps a completion closed when a Done task moves to another status', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      status: 'ready' as const,
      due: null,
      title: 'Clean kitchen',
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Dishes',
          estimateSeconds: 600,
          status: 'done' as const,
          timeSpentSeconds: 720,
        },
        {
          id: '8a2d3e4f-5c6b-4d7e-9fa0-1b2c3d4e5f60',
          title: 'Counters',
          estimateSeconds: 300,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    const taskApi = new TaskApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await user.press(await screen.findByRole('button', { name: 'Status, Ready' }));
    await user.press(screen.getByRole('menuitem', { name: 'Done' }));
    await user.press(screen.getByRole('button', { name: 'Complete all steps' }));
    await user.press(await screen.findByRole('button', { name: 'Status, Done' }));
    await user.press(screen.getByRole('menuitem', { name: 'Started' }));

    expect(await screen.findByRole('button', { name: 'Status, Started' })).toBeOnTheScreen();
    expect(
      await screen.findByRole('checkbox', { name: 'Mark Counters done', checked: false })
    ).toBeOnTheScreen();
    expect(screen.getByRole('checkbox', { name: 'Dishes done', checked: true })).toBeOnTheScreen();
  });

  it('undoes a step marked done with Undo, and marks it done again with Redo', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      status: 'ready' as const,
      due: null,
      title: 'Buy stamps',
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Buy stamps',
          estimateSeconds: 1200,
          status: 'ready' as const,
          timeSpentSeconds: null,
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
