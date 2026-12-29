import { act, screen, userEvent, within } from '@testing-library/react-native';

import { FailingTaskListApiFake } from '../../_fakes/task/failing-task-list-api.fake';
import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { UnendingTaskListApiFake } from '../../_fakes/task/unending-task-list-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { toOneStepTask } from '../../_fixtures/task/one-step-task';
import { openTasks } from '../../_fixtures/task/task-routes';

describe('task screen', () => {
  it('shows that tasks are loading while waiting for the list', async () => {
    const taskApi = new UnendingTaskListApiFake();
    const clients = createAppClientsFake({ taskApi });

    await openTasks(clients);

    expect(screen.getByText('Loading your tasks…')).toBeOnTheScreen();
  });

  it('shows only "No tasks yet." and "Add a task" when the user has no tasks, and opens the add window from there', async () => {
    const user = userEvent.setup();

    await openTasks(createAppClientsFake());

    expect(await screen.findByText('No tasks yet.')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: /^View, / })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Search tasks' })).toBeNull();

    await user.press(screen.getByRole('button', { name: 'Add a task' }));

    expect(await screen.findByLabelText('Task title')).toBeOnTheScreen();
  });

  it('keeps the views on the page when the only task is archived', async () => {
    const taskApi = new TaskApiFake([toOneStepTask('a', 'Return library books', 'archived')]);

    await openTasks(createAppClientsFake({ taskApi }));

    expect(
      await screen.findByRole('button', { name: 'View, All tasks, 0 tasks' })
    ).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Add a task' })).toBeNull();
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

  it('opens the task editor when the user presses the title of the task', async () => {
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

    await userEvent.setup().press(await screen.findByText('Pay rent'));

    expect(await screen.findByRole('button', { name: 'Back to tasks' })).toBeOnTheScreen();
  });

  it('reloads the task list when the user retries after a loading error', async () => {
    const taskApi = new FailingTaskListApiFake(new Error('Request failed'));
    const clients = createAppClientsFake({ taskApi });

    await openTasks(clients);

    expect(await screen.findByText('Your tasks could not be loaded.')).toBeOnTheScreen();

    await userEvent.setup().press(await screen.findByRole('button', { name: 'Try again' }));

    expect(await screen.findByText('No tasks yet.')).toBeOnTheScreen();
  });

  it('shows the search text again when a reload during a search fails and the user retries', async () => {
    const user = userEvent.setup();
    const taskApi = new TaskApiFake([
      toOneStepTask('a', 'Buy milk', 'ready'),
      toOneStepTask('b', 'Pay rent', 'ready'),
    ]);
    const clients = createAppClientsFake({ taskApi });
    await openTasks(clients);
    await user.press(await screen.findByRole('button', { name: 'Search tasks' }));
    await user.type(screen.getByLabelText('Search tasks'), 'milk');
    jest.spyOn(taskApi, 'listTasks').mockRejectedValueOnce(new Error('Read failed'));

    await act(async () => clients.deviceData.notify('copyReplaced'));
    await user.press(await screen.findByRole('button', { name: 'Try again' }));

    expect(await screen.findByLabelText('Search tasks')).toHaveDisplayValue('milk');
    expect(within(screen.getByLabelText('Tasks')).getAllByRole('link')).toHaveLength(1);
  });

  it('cancels loading the list when the user leaves the screen', async () => {
    const taskApi = new UnendingTaskListApiFake();
    await openTasks(createAppClientsFake({ taskApi }));

    expect(screen.getByText('Loading your tasks…')).toBeOnTheScreen();
    expect(taskApi.listSignals.some(signal => signal.aborted)).toBe(false);

    await screen.unmount();

    expect(taskApi.listSignals).not.toHaveLength(0);
    expect(taskApi.listSignals.every(signal => signal.aborted)).toBe(true);
  });
});
