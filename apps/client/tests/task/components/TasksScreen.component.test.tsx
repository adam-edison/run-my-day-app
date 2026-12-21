import { screen, userEvent, within } from '@testing-library/react-native';

import { FailingTaskListApiFake } from '../../_fakes/task/failing-task-list-api.fake';
import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { UnendingTaskListApiFake } from '../../_fakes/task/unending-task-list-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openTasks } from '../../_fixtures/task/task-routes';

describe('task screen', () => {
  it('shows that tasks are loading while waiting for the list', async () => {
    const taskApi = new UnendingTaskListApiFake();
    const clients = createAppClientsFake({ taskApi });

    await openTasks(clients);

    expect(screen.getByText('Loading your tasks…')).toBeOnTheScreen();
  });

  it('shows an empty list when the user has no tasks', async () => {
    const clients = createAppClientsFake();

    await openTasks(clients);

    expect(await screen.findByText('No tasks yet.')).toBeOnTheScreen();
  });

  it('shows task links in the order the server returns them', async () => {
    const taskApi = new TaskApiFake([
      {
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
            id: 's1',
            title: 'Pay rent',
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
      },
      {
        id: 'b',
        createdAt: '2026-12-10T11:00:00.000Z',
        lastCompletedAt: null,
        completionCount: 0,
        status: 'ready' as const,
        priority: 'none' as const,
        notes: '',
        due: null,
        repeat: null,
        title: 'Call the dentist',
        groups: [],
        steps: [
          {
            id: 's2',
            title: 'Call the dentist',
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
      },
    ]);
    const clients = createAppClientsFake({ taskApi });

    await openTasks(clients);

    const list = await screen.findByLabelText('Tasks');
    const items = within(list).getAllByRole('link');
    expect(items).toHaveLength(2);
    expect(items[0]).toHaveAccessibleName('Pay rent');
    expect(items[1]).toHaveAccessibleName('Call the dentist');
  });

  it("opens the task editor when the user presses the task's estimate", async () => {
    const taskApi = new TaskApiFake([
      {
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
            id: 's1',
            title: 'Pay rent',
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
      },
    ]);
    await openTasks(createAppClientsFake({ taskApi }));

    await userEvent.setup().press(await screen.findByText('5 min'));

    expect(await screen.findByRole('button', { name: 'Back' })).toBeOnTheScreen();
  });

  it("shows each task's step count and its estimate as the sum of its steps' estimates", async () => {
    const taskApi = new TaskApiFake([
      {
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
            id: 's1',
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
          {
            id: 's2',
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
          {
            id: 's3',
            title: 'Floor',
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
      },
    ]);
    const clients = createAppClientsFake({ taskApi });

    await openTasks(clients);

    expect(await screen.findByText('3 steps')).toBeOnTheScreen();
    expect(screen.getByText('25 min')).toBeOnTheScreen();
  });

  it('reloads the task list when the user retries after a loading error', async () => {
    const taskApi = new FailingTaskListApiFake(new Error('Request failed'));
    const clients = createAppClientsFake({ taskApi });

    await openTasks(clients);

    expect(await screen.findByText('Your tasks could not be loaded.')).toBeOnTheScreen();

    await userEvent.setup().press(await screen.findByRole('button', { name: 'Try again' }));

    expect(await screen.findByText('No tasks yet.')).toBeOnTheScreen();
  });

  it('cancels loading the list when the user leaves the screen', async () => {
    const taskApi = new UnendingTaskListApiFake();
    await openTasks(createAppClientsFake({ taskApi }));

    expect(screen.getByText('Loading your tasks…')).toBeOnTheScreen();
    expect(taskApi.listSignals.map(signal => signal.aborted)).toEqual([false]);

    await screen.unmount();

    expect(taskApi.listSignals.map(signal => signal.aborted)).toEqual([true]);
  });
});
