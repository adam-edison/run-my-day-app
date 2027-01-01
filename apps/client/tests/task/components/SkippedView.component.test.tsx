import { screen, userEvent, within } from '@testing-library/react-native';

import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { TaskListApiFake } from '../../_fakes/task/task-list-api.fake';
import { TaskViewApiFake } from '../../_fakes/task-view/task-view-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openAddWindow } from '../../_fixtures/task/add-window';
import { toOneStepTask } from '../../_fixtures/task/one-step-task';
import { openTasks } from '../../_fixtures/task/task-routes';
import {
  chooseView,
  closeSheet,
  openFilters,
  openSorts,
  openViews,
  readViewRows,
} from '../../_fixtures/task-view/view-tools';

const due = { date: '2026-12-17', time: null, isOptional: false };

describe('the built-in Skipped view on the Tasks page', () => {
  it('shows the reason in the place of the date, with the newest skip first', async () => {
    const user = userEvent.setup();
    const taskApi = new TaskApiFake([
      { ...toOneStepTask('a', 'Water plants', 'ready'), due },
      toOneStepTask('b', 'Dishes', 'ready'),
      { ...toOneStepTask('c', 'Clean the coffee machine', 'ready'), due },
    ]);
    const skippedTasks = [
      { taskId: 'a', reason: 'skipped' as const, skippedAt: '2026-12-17T07:00:00.000Z' },
      { taskId: 'c', reason: 'viewTimeUp' as const, skippedAt: '2026-12-17T07:10:00.000Z' },
    ];
    const clients = createAppClientsFake({ taskApi });
    const taskListApi = new TaskListApiFake(clients, skippedTasks);
    await openTasks({ ...clients, taskListApi });

    expect(screen.getByRole('link', { name: 'Water plants, Today' })).toBeOnTheScreen();

    await chooseView(user, 'Skipped');

    const links = within(screen.getByLabelText('Tasks')).getAllByRole('link');
    expect(links.map(link => link.props.accessibilityLabel)).toEqual([
      "Clean the coffee machine, The view's time was up",
      'Water plants, Skipped by you',
    ]);
    expect(screen.getByRole('button', { name: 'View, Skipped, 2 tasks' })).toBeOnTheScreen();
    expect(screen.queryByText('Today')).toBeNull();
  });

  it('comes below Recently Added without a menu, and says "Nothing was skipped." when it is empty', async () => {
    const user = userEvent.setup();
    const taskApi = new TaskApiFake([toOneStepTask('a', 'Water plants', 'ready')]);
    const taskViewApi = new TaskViewApiFake([]);
    await openTasks(createAppClientsFake({ taskApi, taskViewApi }));

    const rows = await readViewRows(user);
    const menu = screen.queryByRole('button', { name: 'More for Skipped' });
    await user.press(screen.getByRole('button', { name: 'Skipped' }));

    expect(rows).toEqual(['All tasks1', expect.any(String), 'Skipped0', 'Archived0']);
    expect(rows[1]).toMatch(/^Recently Added/);
    expect(menu).toBeNull();
    expect(screen.getByText('Nothing was skipped.')).toBeOnTheScreen();
    expect(screen.queryByText('No tasks match.')).toBeNull();
  });

  it('says "No tasks match." for a search after you clear its filter', async () => {
    const user = userEvent.setup();
    const taskApi = new TaskApiFake([toOneStepTask('a', 'Water plants', 'ready')]);
    await openTasks(createAppClientsFake({ taskApi }));
    await chooseView(user, 'Skipped');
    const filters = within(await openFilters(user));

    await user.press(filters.getByRole('button', { name: 'Clear' }));
    await closeSheet(user);

    expect(screen.getByRole('link', { name: 'Water plants' })).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Search tasks' }));
    await user.type(screen.getByLabelText('Search tasks'), 'zzz');

    expect(await screen.findByText('No tasks match.')).toBeOnTheScreen();
    expect(screen.queryByText('Nothing was skipped.')).toBeNull();
  });

  it('shows its filter and its sort with the field "Skipped"', async () => {
    const user = userEvent.setup();
    const taskApi = new TaskApiFake([toOneStepTask('a', 'Water plants', 'ready')]);
    await openTasks(createAppClientsFake({ taskApi }));
    await chooseView(user, 'Skipped');

    const filters = within(await openFilters(user));

    expect(filters.getByText('Skipped')).toBeOnTheScreen();
    expect(filters.getByText('is not empty')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Close' }));
    const sorts = within(await openSorts(user));

    expect(sorts.getByText('Skipped')).toBeOnTheScreen();
  });

  it('starts a new task with the usual empty fields', async () => {
    const user = userEvent.setup();
    const taskApi = new TaskApiFake([toOneStepTask('a', 'Water plants', 'ready')]);
    await openTasks(createAppClientsFake({ taskApi }));
    await chooseView(user, 'Skipped');

    await user.type(await openAddWindow(user), 'Book flight');
    await user.press(screen.getByRole('button', { name: 'Add task' }));
    await openViews(user);

    expect(taskApi.tasks.at(-1)).toMatchObject({
      title: 'Book flight',
      status: 'ready',
      priority: 'none',
      due: null,
    });
  });
});
