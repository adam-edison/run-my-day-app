import { act, fireEvent, screen, userEvent, within } from '@testing-library/react-native';

import { ClockClientFake } from '../../_fakes/clock/clock-client.fake';
import { DayAndTimeApiFake } from '../../_fakes/day-and-time/day-and-time-api.fake';
import { DeviceTimeZoneFake } from '../../_fakes/day-and-time/device-time-zone.fake';
import { LabelApiFake } from '../../_fakes/label/label-api.fake';
import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { TaskListApiFake } from '../../_fakes/task/task-list-api.fake';
import { TaskViewApiFake } from '../../_fakes/task-view/task-view-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { toNumberedTasks } from '../../_fixtures/device-data/numbered-tasks';
import { openAddWindow } from '../../_fixtures/task/add-window';
import { openTasks } from '../../_fixtures/task/task-routes';
import { openFilters, openSorts, openViews } from '../../_fixtures/task-view/view-tools';

const endOfFirstPage = {
  nativeEvent: {
    contentOffset: { x: 0, y: 4500 },
    contentSize: { width: 393, height: 5000 },
    layoutMeasurement: { width: 393, height: 500 },
  },
};

describe('task list paging', () => {
  it('loads 100 of 250 tasks, counts all 250, and loads the next 100 near the end of the list', async () => {
    const taskApi = new TaskApiFake(toNumberedTasks(250));
    const taskListApi = new TaskListApiFake({
      taskApi,
      labelApi: new LabelApiFake(),
      dayAndTimeApi: new DayAndTimeApiFake(),
      deviceTimeZone: new DeviceTimeZoneFake('America/New_York'),
      clock: new ClockClientFake(new Date('2026-12-18T06:00:00.000Z')),
    });
    await openTasks(createAppClientsFake({ taskApi, taskListApi }));

    const list = await screen.findByLabelText('Tasks');
    expect(screen.getByRole('button', { name: 'View, All tasks, 250 tasks' })).toBeOnTheScreen();
    expect(taskListApi.readRanges).toEqual([{ start: 0, end: 100 }]);

    await act(() =>
      fireEvent(list, 'layout', { nativeEvent: { layout: { width: 393, height: 500 } } })
    );
    await act(() => fireEvent(list, 'contentSizeChange', 393, 5000));
    await act(() => fireEvent.scroll(list, endOfFirstPage));

    expect(taskListApi.readRanges).toEqual([
      { start: 0, end: 100 },
      { start: 100, end: 200 },
    ]);
  });

  it('loads the next 100 tasks without another scroll when a page arrives and the end is still near', async () => {
    const taskApi = new TaskApiFake(toNumberedTasks(350));
    const taskListApi = new TaskListApiFake({
      taskApi,
      labelApi: new LabelApiFake(),
      dayAndTimeApi: new DayAndTimeApiFake(),
      deviceTimeZone: new DeviceTimeZoneFake('America/New_York'),
      clock: new ClockClientFake(new Date('2026-12-18T06:00:00.000Z')),
    });
    await openTasks(createAppClientsFake({ taskApi, taskListApi }));
    const list = await screen.findByLabelText('Tasks');

    await act(() => fireEvent.scroll(list, endOfFirstPage));
    await act(() => fireEvent(list, 'contentSizeChange', 393, 5500));

    expect(taskListApi.readRanges).toEqual([
      { start: 0, end: 100 },
      { start: 100, end: 200 },
      { start: 200, end: 300 },
    ]);
  });

  it('finds a task that was just added with a filter on its title', async () => {
    const user = userEvent.setup();
    const taskApi = new TaskApiFake(toNumberedTasks(150));
    await openTasks(createAppClientsFake({ taskApi }));
    await screen.findByLabelText('Tasks');

    await user.type(await openAddWindow(user), 'Reply to boss', { submitEditing: true });
    await screen.findByRole('button', { name: 'View, All tasks, 151 tasks' });
    const filters = await openFilters(user);
    await user.press(within(filters).getByRole('button', { name: 'Add filter' }));
    await user.type(within(filters).getByLabelText('Value'), 'reply');

    expect(await within(filters).findByText('1 of 151 tasks match')).toBeOnTheScreen();
    expect(within(screen.getByLabelText('Tasks')).getAllByRole('link')).toHaveLength(1);
    expect(screen.getByRole('link', { name: 'Reply to boss' })).toBeOnTheScreen();
  });

  it('offers a task after the first 100 in a filter on chosen tasks', async () => {
    const user = userEvent.setup();
    const taskApi = new TaskApiFake(toNumberedTasks(150));
    await openTasks(createAppClientsFake({ taskApi }));
    await screen.findByLabelText('Tasks');

    const filters = await openFilters(user);
    await user.press(within(filters).getByRole('button', { name: 'Add filter' }));
    await user.press(within(filters).getByRole('button', { name: 'Field, Title' }));
    await user.press(screen.getByRole('menuitem', { name: 'Task' }));
    await user.press(await within(filters).findByRole('button', { name: /^Add a task/ }));
    await user.type(screen.getByLabelText('Find a task'), '0140');

    expect(await screen.findByRole('radio', { name: 'Task 0140' })).toBeOnTheScreen();
  });

  it('gives all 150 tasks a place when the user chooses Manual, also the tasks not loaded yet', async () => {
    const user = userEvent.setup();
    const taskApi = new TaskApiFake(toNumberedTasks(150));
    const taskViewApi = new TaskViewApiFake([
      {
        id: '00000000-0000-4000-8000-000000000001',
        createdAt: '2026-12-10T10:00:00.000Z',
        name: 'My order',
        filter: { type: 'group', match: 'all', conditions: [] },
        sorts: [{ property: 'title', direction: 'descending' }],
        manualOrder: [],
        limit: null,
      },
    ]);
    await openTasks(createAppClientsFake({ taskApi, taskViewApi }));
    const views = await openViews(user);
    await user.press(within(views).getByRole('button', { name: 'My order' }));
    const sorts = await openSorts(user);
    await user.press(within(sorts).getByRole('button', { name: 'Sort field, Title' }));
    await user.press(screen.getByRole('menuitem', { name: 'Manual' }));

    expect(
      await within(sorts).findByRole('button', { name: 'Sort field, Manual' })
    ).toBeOnTheScreen();
    const [view] = await taskViewApi.listTaskViews();
    expect(view?.manualOrder).toEqual(
      toNumberedTasks(150)
        .map(task => task.id)
        .reverse()
    );
  });
});
