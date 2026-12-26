import { describe, expect, it } from 'vitest';

import { everyTaskQuery, openDeviceTaskList } from '../../_fixtures/device-data/device-task-list';
import { toNumberedTasks } from '../../_fixtures/device-data/numbered-tasks';

const { signal } = new AbortController();
const firstPage = { start: 0, end: 100 };

describe('long task list on the device database', () => {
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

  it('reads all 30 pages of a manual view of 3,000 tasks in order', async () => {
    const tasks = toNumberedTasks(3000);
    const manualOrder = tasks.map(task => task.id).reverse();
    const { taskList } = await openDeviceTaskList({ tasks });
    const view = {
      filter: { type: 'group' as const, match: 'all' as const, conditions: [] },
      sorts: [{ property: 'manual' as const, direction: 'ascending' as const }],
      manualOrder,
    };
    const readIds: string[] = [];

    for (let start = 0; start < 3000; start += 100) {
      const range = { start, end: start + 100 };
      const page = await taskList.readTaskList({ ...everyTaskQuery, view }, range, signal);
      readIds.push(...page.tasks.map(task => task.id));
    }

    expect(readIds).toEqual(manualOrder);
  });
});
