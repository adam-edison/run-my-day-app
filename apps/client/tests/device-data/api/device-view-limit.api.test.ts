import { describe, expect, it } from 'vitest';

import { toDeviceTask } from '../../_fixtures/device-data/device-entries';
import { toHeldView, toRoutineWith } from '../../_fixtures/device-data/device-routine';
import { everyTaskQuery, openDeviceTaskList } from '../../_fixtures/device-data/device-task-list';
import { toOneStepTask } from '../../_fixtures/task/one-step-task';
import { toConditionFilter, toSavedView } from '../../_fixtures/task-view/saved-view';

const { signal } = new AbortController();
const firstPage = { start: 0, end: 100 };
const choresId = '0b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c';
const mineId = '1c7b6d2f-3e4a-4f6b-9c8d-0e1f2a3b4c5d';
const isHigh = toConditionFilter({ property: 'priority', operator: 'isAnyOf', value: ['high'] });
const isInRoutine = toConditionFilter({ property: 'routine', operator: 'is', value: true });

describe('the limit of a view on the device database', () => {
  it('counts the first 2 open tasks by the sort, and lists Vacuum and the Done task Clean up after them', async () => {
    const { taskList } = await openDeviceTaskList({
      tasks: [
        toDeviceTask('vacuum', 'Vacuum'),
        toDeviceTask('dust', 'Dust'),
        toDeviceTask('mop', 'Mop'),
        { ...toDeviceTask('clean', 'Clean up'), status: 'done' },
      ],
    });
    const limit = { unit: 'tasks' as const, count: 2 };
    const view = toSavedView(choresId, 'Chores', { limit });

    const page = await taskList.readTaskList({ ...everyTaskQuery, view }, firstPage, signal);

    expect(page.tasks.map(task => task.title)).toEqual(['Dust', 'Mop', 'Clean up', 'Vacuum']);
    expect(page).toMatchObject({ matchCount: 2, afterLimitCount: 2, limitUse: { limit, used: 2 } });
  });

  it('puts Dust of the next day last, and counts Mop, which is overdue, and Read without a due date', async () => {
    const { taskList } = await openDeviceTaskList({
      now: '2026-12-18T15:00:00.000Z',
      tasks: [
        {
          ...toDeviceTask('dust', 'Dust'),
          due: { date: '2026-12-19', time: null, isOptional: false },
        },
        {
          ...toDeviceTask('mop', 'Mop'),
          due: { date: '2026-12-17', time: null, isOptional: false },
        },
        toDeviceTask('read', 'Read'),
        {
          ...toDeviceTask('wash', 'Wash'),
          due: { date: '2026-12-18', time: null, isOptional: false },
        },
      ],
    });
    const limit = { unit: 'tasks' as const, count: 2 };
    const view = toSavedView(choresId, 'Chores', { limit });

    const page = await taskList.readTaskList({ ...everyTaskQuery, view }, firstPage, signal);

    expect(page.tasks.map(task => task.title)).toEqual(['Mop', 'Read', 'Wash', 'Dust']);
    expect(page).toMatchObject({ matchCount: 2, afterLimitCount: 1, notDueCount: 1 });
  });

  it('lists Dust as not due yet when it is due at 02:30 tomorrow, before the day starts at 4:00', async () => {
    const { taskList } = await openDeviceTaskList({
      now: '2026-12-18T15:00:00.000Z',
      tasks: [
        {
          ...toDeviceTask('dust', 'Dust'),
          due: { date: '2026-12-19', time: '02:30', isOptional: false },
        },
        {
          ...toDeviceTask('mop', 'Mop'),
          due: { date: '2026-12-18', time: '23:30', isOptional: false },
        },
      ],
    });
    const limit = { unit: 'tasks' as const, count: 2 };
    const view = toSavedView(choresId, 'Chores', { limit });

    const page = await taskList.readTaskList({ ...everyTaskQuery, view }, firstPage, signal);

    expect(page.tasks.map(task => task.title)).toEqual(['Mop', 'Dust']);
    expect(page).toMatchObject({ matchCount: 1, afterLimitCount: 0, notDueCount: 1 });
  });

  it('lists Call Tokyo office within the limit on Monday in New York, when it is Tuesday in Tokyo', async () => {
    const { taskList } = await openDeviceTaskList({
      now: '2026-12-14T14:00:00.000Z',
      tasks: [
        {
          ...toDeviceTask('bank', 'Call bank'),
          due: { date: '2026-12-15', time: '01:00', isOptional: false },
        },
        {
          ...toDeviceTask('office', 'Call Tokyo office'),
          due: { date: '2026-12-15', time: '01:00', timeZone: 'Asia/Tokyo', isOptional: false },
        },
      ],
    });
    const limit = { unit: 'tasks' as const, count: 2 };
    const view = toSavedView(choresId, 'Calls', { limit });

    const page = await taskList.readTaskList({ ...everyTaskQuery, view }, firstPage, signal);

    expect(page.tasks.map(task => task.title)).toEqual(['Call Tokyo office', 'Call bank']);
    expect(page).toMatchObject({ matchCount: 1, afterLimitCount: 0, notDueCount: 1 });
  });

  it('counts only Mop of 20 minutes with a limit of 10 minutes, and lists it as too long', async () => {
    const mop = toOneStepTask('mop', 'Mop', 'ready');
    const longMop = { ...mop, steps: mop.steps.map(step => ({ ...step, estimateSeconds: 1200 })) };
    const { taskList } = await openDeviceTaskList({
      tasks: [longMop, toOneStepTask('water', 'Water herbs', 'ready')],
    });
    const limit = { unit: 'minutes' as const, count: 10 };
    const query = { ...everyTaskQuery, view: toSavedView(choresId, 'Chores', { limit }) };

    const page = await taskList.readTaskList(query, firstPage, signal);
    const found = await taskList.readTaskList({ ...query, search: 'water' }, firstPage, signal);

    expect(page.tasks.map(task => task.title)).toEqual(['Mop', 'Water herbs']);
    expect(page).toMatchObject({
      matchCount: 1,
      tooLongCount: 1,
      withinCount: 0,
      afterLimitCount: 1,
      fittingLimit: { unit: 'minutes', count: 20 },
      limitUse: { used: 0 },
    });
    expect(found).toMatchObject({ tooLongCount: 0, afterLimitCount: 1, fittingLimit: null });
  });

  it('counts 101 tasks of 1 minute with a limit of 101 minutes, and lists the last one after them', async () => {
    const tasks = Array.from({ length: 102 }, (_, index) => {
      const task = toOneStepTask(`task-${index}`, `Task ${index}`, 'ready');
      return { ...task, steps: task.steps.map(step => ({ ...step, estimateSeconds: 60 })) };
    });
    const { taskList } = await openDeviceTaskList({ tasks });
    const limit = { unit: 'minutes' as const, count: 101 };
    const view = toSavedView(choresId, 'Chores', { limit });

    const page = await taskList.readTaskList({ ...everyTaskQuery, view }, firstPage, signal);

    expect(page).toMatchObject({ matchCount: 101, afterLimitCount: 1, limitUse: { used: 6060 } });
  });

  it('puts the Done task Mop of 20 minutes after Water herbs with a limit of 10 minutes', async () => {
    const mop = toOneStepTask('mop', 'Mop', 'done');
    const longMop = { ...mop, steps: mop.steps.map(step => ({ ...step, estimateSeconds: 1200 })) };
    const { taskList } = await openDeviceTaskList({
      tasks: [longMop, toOneStepTask('water', 'Water herbs', 'ready')],
    });
    const limit = { unit: 'minutes' as const, count: 10 };
    const view = toSavedView(choresId, 'Chores', { limit });

    const page = await taskList.readTaskList({ ...everyTaskQuery, view }, firstPage, signal);

    expect(page.tasks.map(task => task.title)).toEqual(['Water herbs', 'Mop']);
    expect(page).toMatchObject({ matchCount: 1, afterLimitCount: 1 });
    expect(page).toMatchObject({ tooLongCount: 0, fittingLimit: null });
  });

  it('finds a task within the limit and one after it, and keeps the used part of the limit', async () => {
    const { taskList } = await openDeviceTaskList({
      tasks: [toDeviceTask('dust', 'Dust'), toDeviceTask('mop', 'Mop')],
    });
    const limit = { unit: 'tasks' as const, count: 1 };
    const query = { ...everyTaskQuery, view: toSavedView(choresId, 'Chores', { limit }) };

    const outside = await taskList.readTaskList({ ...query, search: 'mop' }, firstPage, signal);
    const inside = await taskList.readTaskList({ ...query, search: 'dust' }, firstPage, signal);

    expect(outside.tasks.map(task => task.title)).toEqual(['Mop']);
    expect(outside).toMatchObject({ matchCount: 0, afterLimitCount: 1, limitUse: { used: 1 } });
    expect(inside.tasks.map(task => task.title)).toEqual(['Dust']);
    expect(inside).toMatchObject({ matchCount: 1, afterLimitCount: 0, limitUse: { used: 1 } });
  });

  it('finds the tasks that a routine reaches only through a view, also the one that its limit leaves out', async () => {
    const limit = { unit: 'tasks' as const, count: 1 };
    const chores = toSavedView(choresId, 'Chores', { filter: isHigh, limit });
    const { taskList } = await openDeviceTaskList({
      tasks: [
        { ...toDeviceTask('dust', 'Dust'), priority: 'high' },
        { ...toDeviceTask('mop', 'Mop'), priority: 'high' },
        toDeviceTask('read', 'Read'),
      ],
      routines: [toRoutineWith('morning', 'Morning routine', [toHeldView(chores)])],
      taskViews: [chores],
    });
    const view = toSavedView(mineId, 'Mine', { filter: isInRoutine });

    const page = await taskList.readTaskList({ ...everyTaskQuery, view }, firstPage, signal);

    expect(page.tasks.map(task => task.title)).toEqual(['Dust', 'Mop']);
  });

  it('saves a new limit, keeps it when a save has none, and removes it with null', async () => {
    const chores = toSavedView(choresId, 'Chores');
    const { taskViewApi } = await openDeviceTaskList({ taskViews: [chores] });
    const { id, filter, sorts } = chores;
    const limit = { unit: 'minutes' as const, count: 45 };

    const limited = await taskViewApi.updateTaskView({ id, filter, sorts, limit }, signal);
    const kept = await taskViewApi.updateTaskView({ id, filter, sorts }, signal);
    const removed = await taskViewApi.updateTaskView({ id, filter, sorts, limit: null }, signal);

    expect(limited).toMatchObject({ view: { limit: { unit: 'minutes', count: 45 } } });
    expect(kept).toMatchObject({ view: { limit: { unit: 'minutes', count: 45 } } });
    expect(removed).toMatchObject({ view: { limit: null } });
  });
});
