import { screen, userEvent, within } from '@testing-library/react-native';

import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { TaskViewApiFake } from '../../_fakes/task-view/task-view-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { toOneStepTask } from '../../_fixtures/task/one-step-task';
import { openTasks } from '../../_fixtures/task/task-routes';
import { closeSheet, openViews } from '../../_fixtures/task-view/view-tools';

describe('task view picker', () => {
  it('shows only the tasks of the chosen view, names the view, hides the Done and Canceled switch while a view is chosen, and goes back to All tasks', async () => {
    const user = userEvent.setup();
    const taskApi = new TaskApiFake([
      {
        id: 'a',
        createdAt: '2026-12-10T10:00:00.000Z',
        lastCompletedAt: null,
        completionCount: 0,
        status: 'started',
        priority: 'none',
        notes: '',
        due: null,
        repeat: null,
        title: 'Reply to boss',
        groups: [],
        steps: [
          {
            id: 's1',
            title: 'Reply',
            estimateSeconds: 300,
            loopCount: 1,
            waitForDone: false,
            groupId: null,
            status: 'ready',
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
        status: 'ready',
        priority: 'none',
        notes: '',
        due: null,
        repeat: null,
        title: 'Pay rent',
        groups: [],
        steps: [
          {
            id: 's2',
            title: 'Pay',
            estimateSeconds: 300,
            loopCount: 1,
            waitForDone: false,
            groupId: null,
            status: 'ready',
            timeSpentSeconds: null,
            finishedRounds: 0,
            finishedLoops: 0,
          },
        ],
      },
    ]);
    const taskViewApi = new TaskViewApiFake([
      {
        id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
        createdAt: '2026-12-01T15:00:00.000Z',
        name: 'Started',
        manualOrder: [],
        filter: {
          type: 'group',
          match: 'all',
          conditions: [{ type: 'condition', property: 'status', operator: 'is', value: 'started' }],
        },
        sorts: [],
      },
    ]);

    await openTasks(createAppClientsFake({ taskApi, taskViewApi }));
    const views = await openViews(user);
    await user.press(await within(views).findByRole('button', { name: 'Started' }));

    const list = screen.getByLabelText('Tasks');
    expect(within(list).getAllByRole('link')).toHaveLength(1);
    expect(within(list).getByRole('link', { name: 'Reply to boss' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'View, Started, 1 task' })).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'More' }));
    expect(screen.getByRole('menuitem', { name: 'Filter, 1 filter' })).toBeOnTheScreen();
    expect(screen.queryByText('Show Done and Canceled tasks')).toBeNull();
    await user.press(screen.getByRole('menuitem', { name: 'Filter, 1 filter' }));
    await closeSheet(user);

    await user.press(within(await openViews(user)).getByRole('button', { name: 'All tasks' }));

    expect(within(screen.getByLabelText('Tasks')).getAllByRole('link')).toHaveLength(2);
    expect(screen.getByRole('button', { name: 'View, All tasks, 2 tasks' })).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'More' }));
    expect(screen.getByText('Show Done and Canceled tasks')).toBeOnTheScreen();
  });

  it('finds a task by the title of one of its steps, says when nothing matches, and shows every task after the search closes', async () => {
    const user = userEvent.setup();
    const taskApi = new TaskApiFake([
      {
        id: 'a',
        createdAt: '2026-12-10T10:00:00.000Z',
        lastCompletedAt: null,
        completionCount: 0,
        status: 'ready',
        priority: 'none',
        notes: '',
        due: null,
        repeat: null,
        title: 'Clean kitchen',
        groups: [],
        steps: [
          {
            id: 's1',
            title: 'Dishes',
            estimateSeconds: 300,
            loopCount: 1,
            waitForDone: false,
            groupId: null,
            status: 'ready',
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
        status: 'ready',
        priority: 'none',
        notes: '',
        due: null,
        repeat: null,
        title: 'Pay rent',
        groups: [],
        steps: [
          {
            id: 's2',
            title: 'Pay',
            estimateSeconds: 300,
            loopCount: 1,
            waitForDone: false,
            groupId: null,
            status: 'ready',
            timeSpentSeconds: null,
            finishedRounds: 0,
            finishedLoops: 0,
          },
        ],
      },
    ]);

    await openTasks(createAppClientsFake({ taskApi }));
    await screen.findByLabelText('Tasks');
    await user.press(screen.getByRole('button', { name: 'Search tasks' }));
    await user.type(screen.getByPlaceholderText('Search tasks'), 'dish');

    const list = screen.getByLabelText('Tasks');
    expect(within(list).getAllByRole('link')).toHaveLength(1);
    expect(within(list).getByRole('link', { name: 'Clean kitchen' })).toBeOnTheScreen();

    await user.type(screen.getByPlaceholderText('Search tasks'), 'washer');

    expect(screen.getByText('No tasks match.')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Close search' }));

    expect(within(screen.getByLabelText('Tasks')).getAllByRole('link')).toHaveLength(2);
  });

  it('finds views by name in the "Find a view" box', async () => {
    const user = userEvent.setup();
    const emptyFilter = { type: 'group' as const, match: 'all' as const, conditions: [] };
    const taskApi = new TaskApiFake([toOneStepTask('a', 'Buy milk', 'ready')]);
    const taskViewApi = new TaskViewApiFake([
      {
        id: 'v1',
        createdAt: '2026-12-01T15:00:00.000Z',
        name: 'Email',
        manualOrder: [],
        filter: emptyFilter,
        sorts: [],
      },
      {
        id: 'v2',
        createdAt: '2026-12-02T15:00:00.000Z',
        name: 'Errands',
        manualOrder: [],
        filter: emptyFilter,
        sorts: [],
      },
    ]);

    await openTasks(createAppClientsFake({ taskApi, taskViewApi }));
    const views = await openViews(user);
    await within(views).findByRole('button', { name: 'Email' });
    await user.type(screen.getByLabelText('Find a view'), 'err');

    expect(within(views).queryByRole('button', { name: 'Email' })).toBeNull();
    expect(within(views).getByRole('button', { name: 'Errands' })).toBeOnTheScreen();
  });
});
