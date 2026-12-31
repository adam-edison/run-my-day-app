import { describe, expect, it } from 'vitest';

import { applyTaskCompletion, applyTaskSave } from '../../src/sync/task-device-changes.helpers';
import { toMoment } from '../_fixtures/task/device-moment';
import { checkOff, toCleanKitchen } from '../_fixtures/task/task-completion';

const dishesId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e01';
const floorId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e02';
const withoutFloor = {
  groups: { added: [], changed: [], deletedIds: [] },
  steps: { added: [], changed: [], deletedIds: [floorId] },
};

describe('extra completions by a save', () => {
  it('completes a task early when its last open step is deleted, and keeps its due date', () => {
    const task = toCleanKitchen({
      due: { date: '2026-12-20', time: null, isOptional: false },
      extraCompletions: true,
    });
    const { task: halfDone } = checkOff(task, dishesId);

    const saved = applyTaskSave(
      halfDone,
      { id: task.id, editEventId: null, stepChanges: withoutFloor },
      toMoment('2026-12-17T08:00:00.000Z')
    );

    expect(saved).toMatchObject({
      type: 'changed',
      task: {
        status: 'ready',
        due: { date: '2026-12-20' },
        completionCount: 1,
        steps: [{ id: dishesId, status: 'ready' }],
      },
    });
  });

  it('counts the postponement of a save that moves the due date to tomorrow and deletes the last open step', () => {
    const task = toCleanKitchen({
      due: { date: '2026-12-17', time: null, isOptional: false },
      postponeCount: 1,
      extraCompletions: true,
    });
    const { task: halfDone } = checkOff(task, dishesId);

    const saved = applyTaskSave(
      halfDone,
      {
        id: task.id,
        editEventId: null,
        due: { date: '2026-12-18', time: null, isOptional: false },
        postponeChange: 1,
        stepChanges: withoutFloor,
      },
      toMoment('2026-12-17T08:00:00.000Z')
    );

    expect(saved).toMatchObject({
      task: { status: 'ready', due: { date: '2026-12-18' }, postponeCount: 2, completionCount: 1 },
    });
  });

  it('makes a task without a due date Ready again before any day and time settings are saved', () => {
    const task = toCleanKitchen({ due: null, extraCompletions: true });

    const completed = applyTaskCompletion(
      task,
      { id: task.id },
      { history: [], now: '2026-12-17T08:00:00.000Z', routines: [] }
    );

    expect(completed).toMatchObject({ task: { status: 'ready', completionCount: 1 } });
  });
});
