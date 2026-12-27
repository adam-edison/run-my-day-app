import { screen, userEvent, waitFor, within } from '@testing-library/react-native';

import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { TaskViewApiFake } from '../../_fakes/task-view/task-view-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { toOneStepTask } from '../../_fixtures/task/one-step-task';
import { openTasks } from '../../_fixtures/task/task-routes';
import { openAddWindow } from '../../_fixtures/task/add-window';
import { openViews } from '../../_fixtures/task-view/view-tools';

describe('adding a task on the Tasks page with a view chosen', () => {
  it('lists the Inbox view with its count, shows only Inbox tasks in it, and adds an Inbox task there', async () => {
    const user = userEvent.setup();
    const taskApi = new TaskApiFake([
      toOneStepTask('a', 'Call the dentist', 'inbox'),
      toOneStepTask('b', 'Prep slides', 'ready'),
    ]);

    await openTasks(createAppClientsFake({ taskApi, taskViewApi: new TaskViewApiFake([]) }));
    const views = await openViews(user);
    const inbox = await within(views).findByRole('button', { name: 'Inbox' });
    expect(within(inbox).getByText('1')).toBeOnTheScreen();
    await user.press(inbox);

    const list = screen.getByLabelText('Tasks');
    expect(screen.getByRole('button', { name: 'View, Inbox, 1 task' })).toBeOnTheScreen();
    expect(within(list).getAllByRole('link')).toHaveLength(1);
    expect(within(list).getByRole('link', { name: 'Call the dentist' })).toBeOnTheScreen();

    await user.type(await openAddWindow(user), 'Book flight');
    await user.press(screen.getByRole('button', { name: 'Add task' }));

    expect(await within(list).findByRole('link', { name: 'Book flight' })).toBeOnTheScreen();
    expect(taskApi.tasks.map(task => [task.title, task.status])).toEqual([
      ['Call the dentist', 'inbox'],
      ['Prep slides', 'ready'],
      ['Book flight', 'inbox'],
    ]);
  });

  it('starts the new task as Ready and due today in a view of Ready tasks with a due date, and keeps a status chosen before adding', async () => {
    const user = userEvent.setup();
    const taskApi = new TaskApiFake([toOneStepTask('a', 'Prep slides', 'ready')]);
    const taskViewApi = new TaskViewApiFake([
      {
        id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
        createdAt: '2026-12-01T15:00:00.000Z',
        name: 'Due soon',
        manualOrder: [],
        filter: {
          type: 'group',
          match: 'all',
          conditions: [
            {
              type: 'condition',
              property: 'status',
              operator: 'isAnyOf',
              value: ['ready', 'started'],
            },
            { type: 'condition', property: 'due', operator: 'isNotEmpty' },
          ],
        },
        sorts: [],
      },
    ]);

    await openTasks(createAppClientsFake({ taskApi, taskViewApi }));
    const views = await openViews(user);
    await user.press(await within(views).findByRole('button', { name: 'Due soon' }));

    const title = await openAddWindow(user);
    expect(screen.getByRole('button', { name: 'Status, Ready' })).toBeOnTheScreen();
    await user.type(title, 'Pay rent');
    await user.press(screen.getByRole('button', { name: 'Add task' }));
    const list = screen.getByLabelText('Tasks');
    expect(await within(list).findByRole('link', { name: /^Pay rent/ })).toBeOnTheScreen();

    await user.type(await openAddWindow(user), 'Call bank');
    await user.press(screen.getByRole('button', { name: 'Status, Ready' }));
    await user.press(await screen.findByRole('menuitem', { name: 'Inbox' }));
    await user.press(screen.getByRole('button', { name: 'Add task' }));

    await waitFor(() => expect(screen.queryByLabelText('Add a task')).toBeNull());
    expect(taskApi.tasks.map(task => [task.title, task.status, task.due])).toEqual([
      ['Prep slides', 'ready', null],
      ['Pay rent', 'ready', { date: '2026-12-17', time: null, isOptional: false }],
      ['Call bank', 'inbox', { date: '2026-12-17', time: null, isOptional: false }],
    ]);
  });

  it('finds an archived task only in the Archived view, and brings it back to All tasks as Ready', async () => {
    const user = userEvent.setup();
    const taskApi = new TaskApiFake([
      toOneStepTask('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11', 'Return library books', 'archived'),
    ]);
    await openTasks(createAppClientsFake({ taskApi, taskViewApi: new TaskViewApiFake([]) }));
    expect(
      await screen.findByRole('button', { name: 'View, All tasks, 0 tasks' })
    ).toBeOnTheScreen();
    expect(screen.queryByRole('link', { name: 'Return library books' })).toBeNull();

    const views = within(await openViews(user));
    expect(views.queryByRole('button', { name: 'More for Archived' })).toBeNull();
    await user.press(await views.findByRole('button', { name: 'Archived' }));
    expect(screen.getByRole('button', { name: 'View, Archived, 1 task' })).toBeOnTheScreen();
    await user.press(screen.getByRole('link', { name: 'Return library books' }));
    await user.press(await screen.findByRole('button', { name: 'Status, Archived' }));
    await user.press(screen.getByRole('menuitem', { name: 'Ready' }));
    await screen.findByRole('button', { name: 'Status, Ready' });
    await user.press(screen.getByRole('button', { name: 'Back to tasks' }));

    expect(
      await screen.findByRole('button', { name: 'View, Archived, 0 tasks' })
    ).toBeOnTheScreen();
    await user.press(within(await openViews(user)).getByRole('button', { name: 'All tasks' }));
    expect(screen.getByRole('button', { name: 'View, All tasks, 1 task' })).toBeOnTheScreen();
    expect(screen.getByRole('link', { name: 'Return library books' })).toBeOnTheScreen();
  });
});
