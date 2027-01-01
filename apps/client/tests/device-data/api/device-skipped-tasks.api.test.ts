import { describe, expect, it } from 'vitest';

import { toDeviceTask } from '../../_fixtures/device-data/device-entries';
import {
  readSkipped,
  showerId,
  showerStepId,
  toShower,
  toSkip,
} from '../../_fixtures/device-data/device-skipped-tasks';
import { openDeviceTaskList } from '../../_fixtures/device-data/device-task-list';
import { toSavedRun } from '../../_fixtures/routine-run/saved-run';
import { toConditionFilter, toSavedView } from '../../_fixtures/task-view/saved-view';

const runId = '9d1e2f3a-4b5c-4d6e-8f7a-0b1c2d3e4f5a';
const plantsId = 'a1b2c3d4-0000-4000-8000-000000000001';

describe('the tasks that the last run skipped, on the device database', () => {
  it('hold "Shower" right after you skip it, while its run goes on and after the run ended', async () => {
    const { taskList, runs } = await openDeviceTaskList({ tasks: [toShower()] });
    const run = toSavedRun(runId, 'Morning routine');
    const skippedShower = {
      taskId: showerId,
      stepId: showerStepId,
      startedAt: '2026-12-16T07:00:00.000Z',
      estimateSeconds: 300,
      realSeconds: 0,
      outcome: 'skipped' as const,
      skippedAfterMilliseconds: 60_000,
      pausedSeconds: 0,
      addedSeconds: 0,
      place: {
        position: 0,
        entryKey: 'shower-entry',
        routines: [],
        groups: [],
        loopNumber: 1,
        loopCount: 1,
      },
    };
    await runs.saveRun(run);
    const whilePlaying = await readSkipped(taskList);
    await runs.saveRun({ ...run, currentIndex: 1, stepRuns: [skippedShower] });
    const afterSkip = await readSkipped(taskList);
    await runs.recordRunEnd({
      runId,
      routineId: '2a3b4c5d-6e7f-4a8b-9c0d-1e2f3a4b5c6d',
      routineName: 'Morning routine',
      endedAt: '2026-12-16T07:01:00.000Z',
      outcome: 'complete' as const,
      pauseChanges: [],
      extensions: [],
      stepRuns: [skippedShower],
    });
    await runs.removeRun(runId);
    const afterRun = await readSkipped(taskList);

    expect(whilePlaying).toEqual([]);
    expect(afterSkip).toEqual(['Shower, skipped']);
    expect(afterRun).toEqual(['Shower, skipped']);
  });

  it('leave "Shower" out when it plays again on this device after the skip that the server sent', async () => {
    const { taskList, runs } = await openDeviceTaskList({
      tasks: [toShower(), { ...toDeviceTask(plantsId, 'Water plants') }],
      lastTaskRuns: [
        toSkip(showerId, '2026-12-15T07:00:00.000Z'),
        toSkip(plantsId, '2026-12-15T07:10:00.000Z'),
      ],
    });
    const before = await readSkipped(taskList);

    await runs.saveRun(toSavedRun(runId, 'Morning routine'));

    expect(before).toEqual(['Water plants, skipped', 'Shower, skipped']);
    expect(await readSkipped(taskList)).toEqual(['Water plants, skipped']);
  });

  it('are in a view of a routine that filters by "Skipped"', async () => {
    const filter = toConditionFilter({ property: 'skippedAt', operator: 'isNotEmpty' });
    const view = { ...toSavedView('c1b2c3d4-0000-4000-8000-000000000042', 'Catch up'), filter };
    const entries = [{ id: 'c1b2c3d4-0000-4000-8000-000000000041', view: { ...view, tasks: [] } }];
    const routine = {
      id: '6e9d7c1f-9e4b-4b54-9f3a-1b2a5a8b0d22',
      createdAt: '2026-12-01T10:00:00.000Z',
      name: 'Evening',
      isArchived: false,
      lastRunAt: null,
      entries,
    };
    const { signal } = new AbortController();
    const { routineApi } = await openDeviceTaskList({
      tasks: [toShower(), toDeviceTask(plantsId, 'Water plants')],
      routines: [routine],
      taskViews: [view],
      lastTaskRuns: [toSkip(plantsId, '2026-12-15T07:10:00.000Z')],
    });

    const loaded = await routineApi.getRoutine({ id: routine.id }, signal);

    expect(loaded).toMatchObject({
      routine: { entries: [{ view: { tasks: [{ title: 'Water plants' }] } }] },
    });
  });
});
