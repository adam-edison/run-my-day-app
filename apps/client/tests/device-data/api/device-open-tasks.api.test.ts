import { describe, expect, it } from 'vitest';

import { toDeviceTask } from '../../_fixtures/device-data/device-entries';
import { toHeldView, toRoutineWith } from '../../_fixtures/device-data/device-routine';
import { newYorkVersion, openDeviceTaskList } from '../../_fixtures/device-data/device-task-list';
import { toConditionFilter, toSavedView } from '../../_fixtures/task-view/saved-view';

const { signal } = new AbortController();

describe('the open tasks on the device database', () => {
  it('reads each Ready and Started task with its steps, and no Done, Canceled, or Archived task', async () => {
    const ready = toDeviceTask('a', 'Dust the shelves');
    const started = { ...toDeviceTask('b', 'Vacuum'), status: 'started' as const };
    const { taskList } = await openDeviceTaskList({
      tasks: [
        ready,
        started,
        { ...toDeviceTask('c', 'Mop'), status: 'done' },
        { ...toDeviceTask('d', 'Paint'), status: 'canceled' },
        { ...toDeviceTask('e', 'Move'), status: 'archived' },
      ],
    });

    const read = await taskList.readOpenTasks(signal);

    expect(read.tasks).toEqual([ready, started]);
    expect(read).toMatchObject({
      routineTaskIds: [],
      labels: [],
      dayAndTimeHistory: [newYorkVersion],
      today: '2026-12-18',
    });
  });

  it('gives an optional task whose date passed the date of today', async () => {
    const vitamins = {
      ...toDeviceTask('a', 'Vitamins'),
      due: { date: '2026-12-18', time: null, isOptional: true },
    };
    const { taskList, clock } = await openDeviceTaskList({ tasks: [vitamins] });

    clock.moment = '2026-12-19T15:00:00.000Z';
    const { tasks, today } = await taskList.readOpenTasks(signal);

    expect(tasks.map(task => task.due?.date)).toEqual(['2026-12-19']);
    expect(today).toBe('2026-12-19');
  });
  it('gives an overdue task that skips missed dates its next date', async () => {
    const run = {
      ...toDeviceTask('a', 'Run'),
      due: { date: '2026-12-14', time: null, isOptional: true },
      repeat: {
        type: 'dueDates' as const,
        ifMissed: 'oweAll' as const,
        rule: { frequency: 'weekly' as const, interval: 1, days: ['monday' as const] },
        ends: { type: 'never' as const },
      },
    };
    const { taskList } = await openDeviceTaskList({ tasks: [run] });

    const { tasks } = await taskList.readOpenTasks(signal);

    expect(tasks.map(task => task.due?.date)).toEqual(['2026-12-21']);
  });

  it('names Dust as a task of a routine when only the view "Chores" of the routine has it', async () => {
    const isHigh = toConditionFilter({
      property: 'priority',
      operator: 'isAnyOf',
      value: ['high'],
    });
    const chores = toSavedView('0b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c', 'Chores', {
      filter: isHigh,
    });
    const { taskList } = await openDeviceTaskList({
      tasks: [{ ...toDeviceTask('dust', 'Dust'), priority: 'high' }, toDeviceTask('read', 'Read')],
      routines: [toRoutineWith('morning', 'Morning routine', [toHeldView(chores)])],
      taskViews: [chores],
    });

    const { routineTaskIds } = await taskList.readOpenTasks(signal);

    expect(routineTaskIds).toEqual(['dust']);
  });
});
