import { describe, expect, it } from 'vitest';

import {
  openDeviceTaskList,
  openUpdatedDeviceTaskList,
} from '../../_fixtures/device-data/device-task-list';
import { toNumberedTasks } from '../../_fixtures/device-data/numbered-tasks';
import { toOneStepTask } from '../../_fixtures/task/one-step-task';

const { signal } = new AbortController();

describe('the sentences of every routine and task on the device database', () => {
  it('lists the sentences of a routine and its inner routine in order, then those of the other tasks', async () => {
    const rent = toOneStepTask('rent', 'Pay rent', 'ready');
    const shower = toOneStepTask('shower', 'Shower', 'ready');
    const dishes = toOneStepTask('dishes', 'Dishes', 'ready');
    const paid = toOneStepTask('paid', 'Paid bill', 'done');
    const saved = {
      createdAt: '2026-12-10T10:00:00.000Z',
      isArchived: false,
      lastRunAt: null,
    };
    const kitchen = {
      ...saved,
      id: 'kitchen',
      name: 'Kitchen',
      announcesEnd: false,
      entries: [{ id: 'dishes-entry', task: dishes }],
    };
    const morning = {
      ...saved,
      id: 'morning',
      name: 'Morning routine',
      entries: [
        { id: 'shower-entry', task: shower },
        { id: 'kitchen-entry', routine: kitchen },
      ],
    };
    const { speechTextApi } = await openDeviceTaskList({
      tasks: [rent, shower, dishes, paid],
      routines: [morning, kitchen],
    });

    const texts = await speechTextApi.listRunnableTexts(signal);

    expect(texts).toEqual([
      'Morning routine',
      'Resuming Shower',
      'Shower, 5 minutes',
      'Kitchen',
      'Resuming Dishes',
      'Dishes, 5 minutes',
      'Morning routine complete',
      'Resuming Pay rent',
      'Pay rent, 5 minutes',
    ]);
  });

  it('reads no full task from a device with 3,000 tasks', async () => {
    let readTaskCount = 0;
    const { speechTextApi } = await openDeviceTaskList({
      tasks: toNumberedTasks(3000),
      onStatement(sql, rowCount) {
        const isTaskRead = sql.startsWith('select') && sql.includes('"task" from "task"');
        readTaskCount += isTaskRead ? rowCount : 0;
      },
    });
    readTaskCount = 0;

    const texts = await speechTextApi.listRunnableTexts(signal);

    expect(texts).toContain('Resuming Task 0001');
    expect(texts).toContain('Resuming Task 3000');
    expect(readTaskCount).toBe(0);
  });

  it('lists the sentences of tasks that an earlier version of the app saved', async () => {
    const shower = toOneStepTask('shower', 'Shower', 'ready');
    const { speechTextApi } = await openUpdatedDeviceTaskList([shower]);

    const texts = await speechTextApi.listRunnableTexts(signal);

    expect(texts).toContain('Resuming Shower');
  });
});
