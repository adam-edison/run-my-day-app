import type { TaskView } from '@run-my-day/core/task-view';
import { screen, userEvent } from '@testing-library/react-native';
import { FlatList } from 'react-native';

import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { TaskViewApiFake } from '../../_fakes/task-view/task-view-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { toNumberedTasks } from '../../_fixtures/device-data/numbered-tasks';
import { readHighlightedRows } from '../../_fixtures/highlighted-rows';
import { giveListItsHeight } from '../../_fixtures/measured-list';
import { openAddWindow } from '../../_fixtures/task/add-window';
import { addTask, filterByTitle } from '../../_fixtures/task/added-task';
import { toOneStepTask } from '../../_fixtures/task/one-step-task';
import { openTasks } from '../../_fixtures/task/task-routes';
import { readLimitHeadings, readTaskTitles } from '../../_fixtures/task-view/task-titles';
import { toManualTaskView, toTaskView } from '../../_fixtures/task-view/task-view';
import { chooseView } from '../../_fixtures/task-view/view-tools';

const dueToday: TaskView = {
  ...toTaskView('due-today', 'Due today'),
  filter: {
    type: 'group',
    match: 'all',
    conditions: [
      { type: 'condition', property: 'due', operator: 'is', value: { daysFromToday: 0 } },
    ],
  },
};

describe('where the Tasks page shows a new task', () => {
  it('keeps "Due today" open when you add "Water the herbs" for today', async () => {
    const taskViewApi = new TaskViewApiFake([dueToday]);
    const taskApi = new TaskApiFake([toOneStepTask('a', 'Pay rent', 'ready')]);
    await openTasks(createAppClientsFake({ taskApi, taskViewApi }));
    const user = userEvent.setup();
    await chooseView(user, 'Due today');

    await addTask(user, 'Water the herbs');

    expect(
      await screen.findByRole('button', { name: 'View, Due today, 1 task' })
    ).toBeOnTheScreen();
    expect(readHighlightedRows('Tasks')).toEqual([expect.stringMatching(/^Water the herbs/)]);
  });

  it('opens "All tasks" when you add "Pack for the trip" for tomorrow in "Due today"', async () => {
    const taskViewApi = new TaskViewApiFake([dueToday]);
    const taskApi = new TaskApiFake([toOneStepTask('a', 'Pay rent', 'ready')]);
    await openTasks(createAppClientsFake({ taskApi, taskViewApi }));
    const user = userEvent.setup();
    await chooseView(user, 'Due today');

    await user.type(await openAddWindow(user), 'Pack for the trip');
    await user.press(screen.getByRole('button', { name: /^Date/ }));
    await user.press(screen.getByRole('button', { name: /^Tomorrow/ }));
    await user.press(screen.getByRole('button', { name: 'Set date' }));
    await user.press(screen.getByRole('button', { name: 'Add task' }));
    await screen.findByText('Added "Pack for the trip".');
    await user.press(screen.getByRole('button', { name: 'Close' }));

    expect(
      await screen.findByRole('button', { name: 'View, All tasks, 2 tasks' })
    ).toBeOnTheScreen();
    expect(readHighlightedRows('Tasks')).toEqual([expect.stringMatching(/^Pack for the trip/)]);
  });

  it('opens "All tasks" when you add a task while the view Archived is open', async () => {
    const taskApi = new TaskApiFake([toOneStepTask('a', 'Old task', 'archived')]);
    await openTasks(createAppClientsFake({ taskApi }));
    const user = userEvent.setup();
    await chooseView(user, 'Archived');

    await addTask(user, 'Pay rent');

    expect(
      await screen.findByRole('button', { name: 'View, All tasks, 1 task' })
    ).toBeOnTheScreen();
    expect(readHighlightedRows('Tasks')).toEqual(['Pay rent']);
  });

  it('keeps an unsaved filter, and highlights "Call the plumber" that matches it', async () => {
    const taskApi = new TaskApiFake([
      toOneStepTask('a', 'Call Sam', 'ready'),
      toOneStepTask('b', 'Pay rent', 'ready'),
    ]);
    await openTasks(createAppClientsFake({ taskApi }));
    const user = userEvent.setup();
    await screen.findByRole('link', { name: 'Pay rent' });
    await filterByTitle(user, 'call');

    await addTask(user, 'Call the plumber');

    expect(await screen.findByRole('link', { name: 'Call the plumber' })).toBeOnTheScreen();
    expect(readTaskTitles()).toHaveLength(2);
    expect(screen.getByRole('button', { name: '1 filter' })).toBeOnTheScreen();
    expect(readHighlightedRows('Tasks')).toEqual(['Call the plumber']);
  });

  it('keeps an unsaved filter that hides "Buy oat milk", and shows no message', async () => {
    const taskApi = new TaskApiFake([toOneStepTask('a', 'Call Sam', 'ready')]);
    await openTasks(createAppClientsFake({ taskApi }));
    const user = userEvent.setup();
    await screen.findByRole('link', { name: 'Call Sam' });
    await filterByTitle(user, 'call');

    await addTask(user, 'Buy oat milk');

    expect(
      await screen.findByRole('button', { name: 'View, All tasks, 1 task' })
    ).toBeOnTheScreen();
    expect(readTaskTitles()).toEqual(['Call Sam']);
    expect(screen.getByRole('button', { name: '1 filter' })).toBeOnTheScreen();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('clears a search that hides the new task', async () => {
    const taskApi = new TaskApiFake([toOneStepTask('a', 'Buy milk', 'ready')]);
    await openTasks(createAppClientsFake({ taskApi }));
    const user = userEvent.setup();
    await user.press(await screen.findByRole('button', { name: 'Search tasks' }));
    await user.type(screen.getByLabelText('Search tasks'), 'milk');

    await addTask(user, 'Pay rent');

    expect(await screen.findByRole('link', { name: 'Pay rent' })).toBeOnTheScreen();
    expect(screen.getByRole('link', { name: 'Buy milk' })).toBeOnTheScreen();
    expect(readHighlightedRows('Tasks')).toEqual(['Pay rent']);
  });

  it('loads the list up to the new task, and scrolls to it, when 250 tasks come before it', async () => {
    const scrollToIndex = jest.spyOn(FlatList.prototype, 'scrollToIndex');
    const taskViewApi = new TaskViewApiFake([
      {
        ...toTaskView('by-title', 'By title'),
        sorts: [{ property: 'title', direction: 'ascending' }],
      },
    ]);
    const taskApi = new TaskApiFake(toNumberedTasks(250));
    await openTasks(createAppClientsFake({ taskApi, taskViewApi }));
    const user = userEvent.setup();
    await chooseView(user, 'By title');

    await addTask(user, 'Water the herbs');

    await screen.findByRole('button', { name: 'View, By title, 251 tasks' });
    await giveListItsHeight('Tasks');
    expect(scrollToIndex).toHaveBeenLastCalledWith(expect.objectContaining({ index: 250 }));
    scrollToIndex.mockRestore();
  });

  it('scrolls to a new task at the end of a view with a manual order', async () => {
    const scrollToIndex = jest.spyOn(FlatList.prototype, 'scrollToIndex');
    const taskViewApi = new TaskViewApiFake([toManualTaskView('mine', 'My order', ['b', 'a'])]);
    const taskApi = new TaskApiFake([
      toOneStepTask('a', 'Pay rent', 'ready'),
      toOneStepTask('b', 'Buy milk', 'ready'),
    ]);
    await openTasks(createAppClientsFake({ taskApi, taskViewApi }));
    const user = userEvent.setup();
    await chooseView(user, 'My order');

    await addTask(user, 'Water the herbs');

    expect(await screen.findByRole('link', { name: 'Water the herbs' })).toBeOnTheScreen();
    expect(readTaskTitles()).toEqual(['Buy milk', 'Pay rent', 'Water the herbs']);
    expect(readHighlightedRows('Tasks')).toEqual(['Water the herbs']);
    await giveListItsHeight('Tasks');
    expect(scrollToIndex).toHaveBeenLastCalledWith(expect.objectContaining({ index: 2 }));
    scrollToIndex.mockRestore();
  });

  it('highlights a new task under "After the limit"', async () => {
    const taskViewApi = new TaskViewApiFake([
      {
        ...toTaskView('one', 'One task'),
        sorts: [{ property: 'title', direction: 'ascending' }],
        limit: { unit: 'tasks', count: 1 },
      },
    ]);
    const taskApi = new TaskApiFake([toOneStepTask('a', 'Buy milk', 'ready')]);
    await openTasks(createAppClientsFake({ taskApi, taskViewApi }));
    const user = userEvent.setup();
    await chooseView(user, 'One task');

    await addTask(user, 'Water the herbs');

    expect(await screen.findByText('After the limit')).toBeOnTheScreen();
    expect(readLimitHeadings()).toEqual(['Within the limit', 'After the limit']);
    expect(readHighlightedRows('Tasks')).toEqual([expect.stringMatching(/^Water the herbs/)]);
  });
});
