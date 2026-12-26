import { userEvent } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { FailingTaskLoadApiFake } from '../../_fakes/task/failing-task-load-api.fake';
import { RefusingTaskLoadApiFake } from '../../_fakes/task/refusing-task-load-api.fake';
import { UnendingTaskLoadApiFake } from '../../_fakes/task/unending-task-load-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openTasks } from '../../_fixtures/task/task-routes';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('loading the task editor', () => {
  it('shows a not-found message when the requested task is missing', async () => {
    const taskApi = new RefusingTaskLoadApiFake('notFound');
    const clients = createAppClientsFake({ taskApi });

    await openTasks(clients, '/tasks/5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11');

    expect(await screen.findByRole('alert')).toHaveTextContent('This task could not be found.');
    expect(screen.queryByLabelText('Title')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Try again' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Back to tasks' })).toBeOnTheScreen();
  });

  it('loads the task when the user retries after a loading error', async () => {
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
      title: 'Pay rent',
      groups: [],
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Transfer money',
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
    const taskApi = new FailingTaskLoadApiFake(task, new Error('Request failed'));
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');

    expect(await screen.findByRole('alert')).toHaveTextContent('Your task could not be loaded.');

    await userEvent
      .setup({ advanceTimers: jest.advanceTimersByTime })
      .press(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByDisplayValue('Pay rent')).toBeOnTheScreen();
  });

  it('cancels loading the task when the user leaves the editor', async () => {
    const taskApi = new UnendingTaskLoadApiFake();
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');

    expect(await screen.findByText('Loading your task…')).toBeOnTheScreen();
    expect(taskApi.loadSignals.map(signal => signal.aborted)).toEqual([false]);

    await screen.unmount();

    expect(taskApi.loadSignals.map(signal => signal.aborted)).toEqual([true]);
  });
});
