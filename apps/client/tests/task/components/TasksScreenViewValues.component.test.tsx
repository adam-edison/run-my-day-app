import { screen, userEvent, waitFor, within } from '@testing-library/react-native';

import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { TaskViewApiFake } from '../../_fakes/task-view/task-view-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { toOneStepTask } from '../../_fixtures/task/one-step-task';
import { openTasks } from '../../_fixtures/task/task-routes';
import { openAddWindow } from '../../_fixtures/task/add-window';
import { chooseView, openFilters, openViews } from '../../_fixtures/task-view/view-tools';

describe('adding a task on the Tasks page with a view chosen', () => {
  it('lists Recently Added with its count and no menu, shows only the tasks of the last 7 days, and puts a new Ready task first', async () => {
    const user = userEvent.setup();
    const taskApi = new TaskApiFake([
      {
        ...toOneStepTask('a', 'Call the dentist', 'ready'),
        createdAt: '2026-12-17T15:00:00.000Z',
      },
      { ...toOneStepTask('b', 'Prep slides', 'ready'), createdAt: '2026-12-10T10:00:00.000Z' },
    ]);

    await openTasks(createAppClientsFake({ taskApi, taskViewApi: new TaskViewApiFake([]) }));
    const views = await openViews(user);
    const recentlyAdded = await within(views).findByRole('button', { name: 'Recently Added' });
    expect(within(recentlyAdded).getByText('1')).toBeOnTheScreen();
    expect(within(views).queryByRole('button', { name: 'More for Recently Added' })).toBeNull();
    await user.press(recentlyAdded);

    const list = screen.getByLabelText('Tasks');
    expect(screen.getByRole('button', { name: 'View, Recently Added, 1 task' })).toBeOnTheScreen();
    expect(within(list).getAllByRole('link')).toHaveLength(1);
    expect(within(list).getByRole('link', { name: 'Call the dentist' })).toBeOnTheScreen();

    await user.type(await openAddWindow(user), 'Book flight');
    await user.press(screen.getByRole('button', { name: 'Add task' }));

    expect(await within(list).findByRole('link', { name: 'Book flight' })).toBeOnTheScreen();
    expect(
      within(list)
        .getAllByRole('link')
        .map(link => link.props.accessibilityLabel)
    ).toEqual(['Book flight', 'Call the dentist']);
    expect(taskApi.tasks.map(task => [task.title, task.status])).toEqual([
      ['Call the dentist', 'ready'],
      ['Prep slides', 'ready'],
      ['Book flight', 'ready'],
    ]);
  });

  it('shows the filter of Recently Added as created after 1 week ago', async () => {
    const user = userEvent.setup();
    const taskApi = new TaskApiFake([toOneStepTask('a', 'Prep slides', 'ready')]);
    await openTasks(createAppClientsFake({ taskApi }));
    await chooseView(user, 'Recently Added');

    const filters = within(await openFilters(user));

    expect(filters.getByText('Created')).toBeOnTheScreen();
    expect(filters.getByText('after')).toBeOnTheScreen();
    expect(filters.getByText('1 week ago')).toBeOnTheScreen();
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
        limit: null,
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
    await user.press(await screen.findByRole('menuitem', { name: 'Started' }));
    await user.press(screen.getByRole('button', { name: 'Add task' }));

    await waitFor(() => expect(screen.queryByLabelText('Add a task')).toBeNull());
    expect(taskApi.tasks.map(task => [task.title, task.status, task.due])).toEqual([
      ['Prep slides', 'ready', null],
      ['Pay rent', 'ready', { date: '2026-12-17', time: null, isOptional: false }],
      ['Call bank', 'started', { date: '2026-12-17', time: null, isOptional: false }],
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
