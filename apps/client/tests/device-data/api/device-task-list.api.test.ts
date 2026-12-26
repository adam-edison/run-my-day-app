import { describe, expect, it } from 'vitest';

import { toDeviceTask, toSaveEntry } from '../../_fixtures/device-data/device-entries';
import {
  everyTaskQuery,
  newYorkVersion,
  openDeviceTaskList,
  openUpdatedDeviceTaskList,
  searchTitles,
  toOneConditionView,
} from '../../_fixtures/device-data/device-task-list';
import { toNumberedTasks } from '../../_fixtures/device-data/numbered-tasks';
import { toOneStepTask } from '../../_fixtures/task/one-step-task';

const { signal } = new AbortController();
const firstPage = { start: 0, end: 100 };

describe('task list on the device database', () => {
  it('reads only the 100 tasks of the first page from a device with 3,000 tasks', async () => {
    let readTaskCount = 0;
    const { taskList } = await openDeviceTaskList({
      tasks: toNumberedTasks(3000),
      onStatement(sql, rowCount) {
        const isTaskRead =
          sql.startsWith('select') && sql.includes('"position", "task" from "task"');
        readTaskCount += isTaskRead ? rowCount : 0;
      },
    });
    readTaskCount = 0;

    const page = await taskList.readTaskList(everyTaskQuery, firstPage, signal);

    expect(readTaskCount).toBe(100);
    expect(page.tasks.map(task => task.title).slice(0, 2)).toEqual(['Task 0001', 'Task 0002']);
    expect(page.tasks).toHaveLength(100);
    expect(page.matchCount).toBe(3000);
    expect(page.allTasksCount).toBe(3000);
  });

  it('gives every task once when the pages are read one after another', async () => {
    const { taskList } = await openDeviceTaskList({ tasks: toNumberedTasks(250) });

    const pages = [
      await taskList.readTaskList(everyTaskQuery, { start: 0, end: 100 }, signal),
      await taskList.readTaskList(everyTaskQuery, { start: 100, end: 200 }, signal),
      await taskList.readTaskList(everyTaskQuery, { start: 200, end: 300 }, signal),
    ];

    const titles = pages.flatMap(page => page.tasks.map(task => task.title));
    expect(titles).toEqual(toNumberedTasks(250).map(task => task.title));
  });

  it('lists more than 1,000 task titles and placed tasks', async () => {
    const { taskList } = await openDeviceTaskList({ tasks: toNumberedTasks(2100) });

    const titles = await taskList.listTaskTitles(signal);
    const placedTasks = await taskList.listPlacedTasks(everyTaskQuery, signal);

    expect(titles.map(task => task.title)).toEqual(toNumberedTasks(2100).map(task => task.title));
    expect(placedTasks.map(task => task.id)).toEqual(toNumberedTasks(2100).map(task => task.id));
  });

  it('finds a title and a step title in any letter case, and finds "%" and "_" as plain text', async () => {
    const { taskList } = await openDeviceTaskList({
      tasks: [
        toDeviceTask('a', 'Aller à l’école'),
        { ...toOneStepTask('b', 'Vaisselle', 'ready'), title: 'Clean kitchen' },
        toDeviceTask('c', 'Finish 100% of it'),
        toDeviceTask('d', 'Rename my_file'),
      ],
    });
    expect(await searchTitles(taskList, 'ÉCOLE')).toEqual(['Aller à l’école']);
    expect(await searchTitles(taskList, ' vaisselle ')).toEqual(['Clean kitchen']);
    expect(await searchTitles(taskList, '%')).toEqual(['Finish 100% of it']);
    expect(await searchTitles(taskList, '_')).toEqual(['Rename my_file']);
  });

  it('puts a new task and a renamed task at their place in a list sorted by title', async () => {
    const { taskList, store } = await openDeviceTaskList({
      tasks: [
        toDeviceTask('a', 'Banana'),
        toDeviceTask('b', 'école'),
        toDeviceTask('c', 'Zebra'),
        toDeviceTask('d', 'apple'),
      ],
    });
    const added = { entry: toSaveEntry('change-1', 'e', 'Eclair'), itemId: 'e' };
    const renamed = { entry: toSaveEntry('change-2', 'c', 'aardvark'), itemId: 'c' };
    store.saveTask(toDeviceTask('e', 'Eclair'), added);
    store.saveTask(toDeviceTask('c', 'aardvark'), renamed);

    const view = {
      filter: { type: 'group' as const, match: 'all' as const, conditions: [] },
      sorts: [{ property: 'title' as const, direction: 'ascending' as const }],
    };
    const page = await taskList.readTaskList({ ...everyTaskQuery, view }, firstPage, signal);

    expect(page.tasks.map(task => task.title)).toEqual([
      'aardvark',
      'apple',
      'Banana',
      'Eclair',
      'école',
    ]);
  });

  it('keeps the title order after 80 tasks are added at the same place', async () => {
    const { taskList, store } = await openDeviceTaskList({
      tasks: [toDeviceTask('first', 'a'), toDeviceTask('last', 'c')],
    });
    const titles = Array.from({ length: 80 }, (_, index) => 'b'.repeat(index + 1));
    titles.forEach((title, index) => {
      const id = `added-${index}`;
      const entry = toSaveEntry(`change-${index}`, id, title);
      store.saveTask(toDeviceTask(id, title), { entry, itemId: id });
    });

    const view = {
      filter: { type: 'group' as const, match: 'all' as const, conditions: [] },
      sorts: [{ property: 'title' as const, direction: 'ascending' as const }],
    };
    const page = await taskList.readTaskList({ ...everyTaskQuery, view }, firstPage, signal);

    expect(page.tasks.map(task => task.title)).toEqual(['a', ...titles, 'c']);
  });

  it('gives an optional task whose date passed its new date when the next day starts', async () => {
    const vitamins = {
      ...toDeviceTask('a', 'Vitamins'),
      due: { date: '2026-12-18', time: null, isOptional: true },
    };
    const rent = {
      ...toDeviceTask('b', 'Pay rent'),
      due: { date: '2026-12-18', time: null, isOptional: false },
    };
    const { taskList, clock } = await openDeviceTaskList({ tasks: [vitamins, rent] });
    const view = toOneConditionView({
      property: 'due',
      operator: 'is',
      value: { daysFromToday: 0 },
    });
    const query = { ...everyTaskQuery, view };

    const today = await taskList.readTaskList(query, firstPage, signal);
    clock.moment = '2026-12-19T15:00:00.000Z';
    const nextDay = await taskList.readTaskList(query, firstPage, signal);

    expect(today.tasks.map(task => task.title)).toEqual(['Vitamins', 'Pay rent']);
    expect(nextDay.tasks.map(({ title, due }) => [title, due?.date])).toEqual([
      ['Vitamins', '2026-12-19'],
    ]);
    expect(nextDay.today).toBe('2026-12-19');
  });

  it('matches the new dates after the start of the day and the time zone change', async () => {
    const task = { ...toDeviceTask('a', 'Pay rent'), createdAt: '2026-12-15T10:00:00.000Z' };
    const { taskList, store } = await openDeviceTaskList({ tasks: [task] });
    const view = toOneConditionView({ property: 'createdAt', operator: 'is', value: '2026-12-15' });
    const query = { ...everyTaskQuery, view };
    const before = await taskList.readTaskList(query, firstPage, signal);
    store.saveHistory([{ ...newYorkVersion, dayStartsAt: '08:00' }]);
    const laterStart = await taskList.readTaskList(query, firstPage, signal);
    store.saveHistory([{ ...newYorkVersion, dayStartsAt: '08:00', timeZone: 'Asia/Tokyo' }]);
    const inTokyo = await taskList.readTaskList(query, firstPage, signal);

    const pages = [before, laterStart, inTokyo];
    expect(pages.map(page => page.matchCount)).toEqual([1, 0, 1]);
  });

  it('finds, sorts, and counts the tasks after the server renames, adds, and removes tasks', async () => {
    const { taskList, store } = await openDeviceTaskList({
      tasks: [
        toDeviceTask('a', 'Pay rent'),
        toDeviceTask('b', 'Buy milk'),
        toDeviceTask('c', 'Call Sam'),
      ],
    });
    const view = {
      filter: { type: 'group' as const, match: 'all' as const, conditions: [] },
      sorts: [{ property: 'title' as const, direction: 'ascending' as const }],
    };

    store.replaceWithServerCopy({
      tasks: [
        toDeviceTask('a', 'Pay rent'),
        toDeviceTask('b', 'Water plants'),
        toDeviceTask('d', 'Dust shelves'),
      ],
      routines: [],
      taskViews: [],
      history: [newYorkVersion],
      loadedAt: '2026-12-18T15:01:00.000Z',
    });
    const page = await taskList.readTaskList({ ...everyTaskQuery, view }, firstPage, signal);

    const titles = page.tasks.map(task => task.title);
    expect(titles).toEqual(['Dust shelves', 'Pay rent', 'Water plants']);
    expect(page.savedCount).toBe(3);
    expect(await searchTitles(taskList, 'milk')).toEqual([]);
    expect(await searchTitles(taskList, 'plants')).toEqual(['Water plants']);
  });

  it('shows, filters, and sorts the tasks of a device database from before the values table', async () => {
    const { taskList } = await openUpdatedDeviceTaskList([
      toDeviceTask('a', 'Pay rent'),
      toDeviceTask('b', 'Buy milk'),
    ]);
    const view = {
      ...toOneConditionView({ property: 'title', operator: 'contains', value: 'Y' }),
      sorts: [{ property: 'title' as const, direction: 'ascending' as const }],
    };

    const page = await taskList.readTaskList({ ...everyTaskQuery, view }, firstPage, signal);

    expect(page.tasks.map(task => task.title)).toEqual(['Buy milk', 'Pay rent']);
  });
});
