import { describe, expect, it } from 'vitest';

import { toDeviceTask } from '../../_fixtures/device-data/device-entries';
import { openDeviceTaskList } from '../../_fixtures/device-data/device-task-list';
import { toHeldView, toRoutineWith } from '../../_fixtures/device-data/device-routine';
import { toConditionFilter, toSavedView } from '../../_fixtures/task-view/saved-view';

const { signal } = new AbortController();
const morningId = '3c9b8d4f-1a2b-4c3d-8e4f-5a6b7c8d9e0f';
const choresId = '0b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c';
const bedId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';
const isHigh = toConditionFilter({ property: 'priority', operator: 'isAnyOf', value: ['high'] });

describe('task views in routines on the device', () => {
  it('reads a view in a routine with every task that matches now, and leaves its limit to the reader', async () => {
    const limit = { unit: 'tasks' as const, count: 1 };
    const chores = toSavedView(choresId, 'Chores', { filter: isHigh, limit });
    const { routineApi } = await openDeviceTaskList({
      tasks: [
        { ...toDeviceTask('vacuum', 'Vacuum'), priority: 'high' },
        { ...toDeviceTask('dust', 'Dust'), priority: 'high' },
        toDeviceTask('read', 'Read'),
      ],
      routines: [toRoutineWith(morningId, 'Morning routine', [toHeldView(chores)])],
      taskViews: [chores],
    });

    const [routine] = await routineApi.listRoutines(signal);
    const [listed] = await routineApi.listRoutineViews(signal);

    const tasks = [{ title: 'Dust' }, { title: 'Vacuum' }];
    expect(routine?.entries).toMatchObject([{ view: { name: 'Chores', limit, tasks } }]);
    expect(listed).toMatchObject({ name: 'Chores', tasks });
  });

  it('lists the tasks of the view that a run holds, not of the view as it is saved now', async () => {
    const chores = toSavedView(choresId, 'Chores');
    const { routineApi } = await openDeviceTaskList({
      tasks: [{ ...toDeviceTask('dust', 'Dust'), priority: 'high' }, toDeviceTask('read', 'Read')],
      taskViews: [chores],
    });

    const [asSaved] = await routineApi.listViewTasks([chores], signal);
    const [asHeld] = await routineApi.listViewTasks([{ ...chores, filter: isHigh }], signal);

    expect(asSaved?.tasks.map(task => task.title)).toEqual(['Dust', 'Read']);
    expect(asHeld?.tasks.map(task => task.title)).toEqual(['Dust']);
  });

  it('saves a view that is added to a routine, and reads it back with its name', async () => {
    const { routineApi, store } = await openDeviceTaskList({
      routines: [toRoutineWith(morningId, 'Morning routine', [])],
      taskViews: [toSavedView(choresId, 'Chores')],
    });
    const entries = [{ taskViewId: choresId }];

    const result = await routineApi.saveRoutine(
      { id: morningId, name: 'Morning routine', entries },
      signal
    );

    expect(result).toMatchObject({
      type: 'saved',
      routine: { entries: [{ view: { id: choresId, name: 'Chores' } }] },
    });
    const saved = store.readSavedEntries().routinesById.get(morningId);
    expect(saved?.entries).toMatchObject([{ taskViewId: choresId }]);
  });

  it('removes a deleted view from every routine, and keeps the other entries', async () => {
    const bed = toDeviceTask(bedId, 'Make bed');
    const chores = toSavedView(choresId, 'Chores');
    const eveningId = '4d0c9e5a-2b3c-4d5e-9f6a-6b7c8d9e0f1a';
    const { routineApi, taskViewApi } = await openDeviceTaskList({
      tasks: [bed],
      routines: [
        toRoutineWith(morningId, 'Morning routine', [{ task: bed }, toHeldView(chores)]),
        toRoutineWith(eveningId, 'Evening routine', [toHeldView(chores)]),
      ],
      taskViews: [chores],
    });

    await taskViewApi.deleteTaskView({ id: choresId }, signal);

    const routines = await routineApi.listRoutines(signal);
    expect(routines.map(routine => routine.entries.length)).toEqual([1, 0]);
    expect(routines[0]?.entries).toMatchObject([{ task: { title: 'Make bed' } }]);
  });
});
