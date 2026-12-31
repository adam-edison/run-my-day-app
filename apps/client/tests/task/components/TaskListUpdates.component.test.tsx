import { act, screen, userEvent, within } from '@testing-library/react-native';

import { ClockClientFake } from '../../_fakes/clock/clock-client.fake';
import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { TaskViewApiFake } from '../../_fakes/task-view/task-view-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { toNumberedTasks } from '../../_fixtures/device-data/numbered-tasks';
import { toOneStepTask } from '../../_fixtures/task/one-step-task';
import { openTasks } from '../../_fixtures/task/task-routes';
import { readTaskTitles } from '../../_fixtures/task-view/task-titles';
import { openViews } from '../../_fixtures/task-view/view-tools';

afterEach(() => {
  jest.useRealTimers();
});

describe('task list updates', () => {
  it('shows the tasks on the device first, and the new title after the server answers', async () => {
    const taskApi = new TaskApiFake([
      toOneStepTask('a', 'Pay rent', 'ready'),
      toOneStepTask('b', 'Buy milk', 'ready'),
    ]);
    const clients = createAppClientsFake({ taskApi });
    await openTasks(clients);
    await screen.findByRole('link', { name: 'Buy milk' });
    const [, milk] = taskApi.tasks;
    await taskApi.saveTask({ ...milk!, status: 'ready', title: 'Buy oat milk', editEventId: null });

    expect(readTaskTitles()).toEqual(['Pay rent', 'Buy milk']);

    await act(async () => clients.deviceData.notify('copyReplaced'));

    expect(readTaskTitles()).toEqual(['Pay rent', 'Buy oat milk']);
  });

  it('shows the full counts of the views, and counts Done tasks after the switch is on', async () => {
    const user = userEvent.setup();
    const taskApi = new TaskApiFake([
      ...toNumberedTasks(150),
      toOneStepTask('done', 'Call Sam', 'done'),
    ]);
    const taskViewApi = new TaskViewApiFake([
      {
        id: '00000000-0000-4000-8000-000000000001',
        createdAt: '2026-12-10T10:00:00.000Z',
        name: 'Ready tasks',
        filter: {
          type: 'group',
          match: 'all',
          conditions: [{ type: 'condition', property: 'status', operator: 'is', value: 'ready' }],
        },
        sorts: [],
        manualOrder: [],
        limit: null,
      },
    ]);
    await openTasks(createAppClientsFake({ taskApi, taskViewApi }));
    await screen.findByRole('button', { name: 'View, All tasks, 150 tasks' });

    await user.press(screen.getByRole('button', { name: 'More' }));
    await user.press(screen.getByText('Show Done and Canceled tasks'));

    expect(
      await screen.findByRole('button', { name: 'View, All tasks, 151 tasks' })
    ).toBeOnTheScreen();

    const views = await openViews(user);
    await user.press(within(views).getByRole('button', { name: 'Ready tasks' }));

    expect(
      await screen.findByRole('button', { name: 'View, Ready tasks, 150 tasks' })
    ).toBeOnTheScreen();
  });

  it('shows the tasks of the new day in a view of tasks due today when the day ends', async () => {
    jest.useFakeTimers();
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const time = new Date('2026-12-19T08:59:30.000Z');
    const due = { time: null, isOptional: false };
    const taskApi = new TaskApiFake([
      { ...toOneStepTask('a', 'Pay rent', 'ready'), due: { ...due, date: '2026-12-18' } },
      { ...toOneStepTask('b', 'Buy milk', 'ready'), due: { ...due, date: '2026-12-19' } },
    ]);
    const taskViewApi = new TaskViewApiFake([
      {
        id: '00000000-0000-4000-8000-000000000001',
        createdAt: '2026-12-10T10:00:00.000Z',
        name: 'Today',
        filter: {
          type: 'group',
          match: 'all',
          conditions: [
            { type: 'condition', property: 'due', operator: 'is', value: { daysFromToday: 0 } },
          ],
        },
        sorts: [],
        manualOrder: [],
        limit: null,
      },
    ]);
    const clock = new ClockClientFake(time);
    await openTasks(createAppClientsFake({ taskApi, taskViewApi, clock }));
    const views = await openViews(user);
    await user.press(within(views).getByRole('button', { name: 'Today' }));
    const titlesBefore = readTaskTitles();

    time.setTime(Date.parse('2026-12-19T09:00:00.000Z'));
    await act(() => jest.advanceTimersByTimeAsync(60_000));

    expect(titlesBefore).toEqual(['Pay rent']);
    expect(readTaskTitles()).toEqual(['Buy milk']);
  });

  it('gives a task from the server the last place in a manual view', async () => {
    const taskApi = new TaskApiFake([
      toOneStepTask('a', 'Pay rent', 'ready'),
      toOneStepTask('b', 'Buy milk', 'ready'),
    ]);
    const taskViewApi = new TaskViewApiFake([
      {
        id: '00000000-0000-4000-8000-000000000001',
        createdAt: '2026-12-10T10:00:00.000Z',
        name: 'My order',
        filter: { type: 'group', match: 'all', conditions: [] },
        sorts: [{ property: 'manual', direction: 'ascending' }],
        manualOrder: ['b', 'a'],
        limit: null,
      },
    ]);
    const clients = createAppClientsFake({ taskApi, taskViewApi });
    await openTasks(clients);
    await screen.findByRole('link', { name: 'Buy milk' });
    const { signal } = new AbortController();
    const result = await taskApi.createTask({ title: 'Call Sam' }, signal);

    await act(async () => clients.deviceData.notify('copyReplaced'));

    const [view] = await taskViewApi.listTaskViews();
    expect(result.type).toBe('created');
    expect(view?.manualOrder).toEqual(['b', 'a', taskApi.tasks[2]?.id]);
  });
});
