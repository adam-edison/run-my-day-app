import { describe, expect, it } from 'vitest';

import { applyTaskCompletion, applyTaskSave } from '../../src/sync/task-device-changes.helpers';
import { toMoment } from '../_fixtures/task/device-moment';
import { checkOff, complete, toCleanKitchen, undoOf } from '../_fixtures/task/task-completion';

const daily = {
  type: 'dueDates' as const,
  ifMissed: 'oweAll' as const,
  rule: { frequency: 'daily' as const, interval: 1, skipWeekends: false },
};
const dishesId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e01';
const floorId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e02';

describe('extra completions', () => {
  it('moves "Meditate" to Dec 19 in the morning, and keeps its due date, its count of 1 of 30, and its postpone count in the evening', () => {
    const meditate = toCleanKitchen({
      title: 'Meditate',
      due: { date: '2026-12-18', time: null, isOptional: false },
      repeat: { ...daily, ends: { type: 'afterCount', count: 30, completedCount: 0 } },
      extraCompletions: true,
    });

    const morning = applyTaskCompletion(
      meditate,
      { id: meditate.id },
      toMoment('2026-12-18T07:00:00.000Z')
    );
    const inTheMorning = morning.type === 'changed' ? morning.task : meditate;
    const evening = applyTaskCompletion(
      inTheMorning,
      { id: meditate.id },
      toMoment('2026-12-18T19:20:00.000Z')
    );

    expect(morning).toMatchObject({
      type: 'changed',
      task: {
        status: 'ready',
        due: { date: '2026-12-19' },
        repeat: { ends: { count: 30, completedCount: 1 } },
        postponeCount: 0,
      },
    });
    expect(evening).toMatchObject({
      type: 'changed',
      task: {
        status: 'ready',
        due: { date: '2026-12-19' },
        repeat: { ends: { count: 30, completedCount: 1 } },
        postponeCount: 0,
        completionCount: 2,
        lastCompletedAt: '2026-12-18T19:20:00.000Z',
        steps: [
          { status: 'ready', timeSpentSeconds: null },
          { status: 'ready', timeSpentSeconds: null },
        ],
      },
    });
  });

  it('moves "Stretch" to the next day when it is completed a day early with extra completions off', () => {
    const stretch = toCleanKitchen({
      title: 'Stretch',
      due: { date: '2026-12-19', time: null, isOptional: false },
      repeat: { ...daily, ends: { type: 'never' } },
      extraCompletions: false,
    });

    const result = applyTaskCompletion(
      stretch,
      { id: stretch.id },
      toMoment('2026-12-18T19:00:00.000Z')
    );

    expect(result).toMatchObject({ task: { status: 'ready', due: { date: '2026-12-20' } } });
  });

  it('makes "Read a book" without a due date Ready again, and Done once the setting is off', () => {
    const readBook = toCleanKitchen({ title: 'Read a book', due: null, extraCompletions: true });

    const extra = complete(readBook);
    const last = complete({ ...extra.task, extraCompletions: false });

    expect(extra.task).toMatchObject({ status: 'ready', due: null, completionCount: 1 });
    expect(extra.task.statusBeforeDone).toBeUndefined();
    expect(last.task).toMatchObject({ status: 'done', completionCount: 2 });
  });

  it('keeps a one-time task that is due tomorrow Ready, and makes it Done on its due date', () => {
    const payRent = toCleanKitchen({
      title: 'Pay rent',
      due: { date: '2026-12-18', time: null, isOptional: false },
      extraCompletions: true,
    });

    const dayBefore = applyTaskCompletion(
      payRent,
      { id: payRent.id },
      toMoment('2026-12-17T08:00:00.000Z')
    );
    const dueDate = applyTaskCompletion(
      payRent,
      { id: payRent.id },
      toMoment('2026-12-18T08:00:00.000Z')
    );

    expect(dayBefore).toMatchObject({ task: { status: 'ready', due: { date: '2026-12-18' } } });
    expect(dueDate).toMatchObject({ task: { status: 'done', due: { date: '2026-12-18' } } });
  });

  it('moves the due date of an overdue task the same way with the setting on and off', () => {
    const overdue = toCleanKitchen({
      due: { date: '2026-12-16', time: null, isOptional: false },
      repeat: { ...daily, ends: { type: 'never' } },
    });

    const on = complete({ ...overdue, extraCompletions: true });
    const off = complete({ ...overdue, extraCompletions: false });

    expect(on.task.due).toEqual({ date: '2026-12-17', time: null, isOptional: false });
    expect(on.task.due).toEqual(off.task.due);
  });

  it('counts 01:00 as the day before when the day starts at 04:00', () => {
    const meditate = toCleanKitchen({
      due: { date: '2026-12-19', time: null, isOptional: false },
      repeat: { ...daily, ends: { type: 'never' } },
      extraCompletions: true,
    });

    const night = applyTaskCompletion(
      meditate,
      { id: meditate.id },
      toMoment('2026-12-19T01:00:00.000Z')
    );
    const morning = applyTaskCompletion(
      meditate,
      { id: meditate.id },
      toMoment('2026-12-19T04:00:00.000Z')
    );

    expect(night).toMatchObject({ task: { due: { date: '2026-12-19' } } });
    expect(morning).toMatchObject({ task: { due: { date: '2026-12-20' } } });
  });

  it('keeps a postpone count of 1 after the last step is done early', () => {
    const task = toCleanKitchen({
      due: { date: '2026-12-20', time: null, isOptional: false },
      postponeCount: 1,
      extraCompletions: true,
    });

    const first = checkOff(task, dishesId);
    const last = checkOff(first.task, floorId, 240);

    expect(first.task).toMatchObject({ completionCount: 0, steps: [{ status: 'done' }, {}] });
    expect(last.task).toMatchObject({
      status: 'ready',
      due: { date: '2026-12-20' },
      postponeCount: 1,
      completionCount: 1,
      steps: [{ status: 'ready' }, { status: 'ready', timeSpentSeconds: null }],
    });
  });

  it('completes a task early when its last open step is deleted, and keeps its due date', () => {
    const task = toCleanKitchen({
      due: { date: '2026-12-20', time: null, isOptional: false },
      extraCompletions: true,
    });
    const { task: halfDone } = checkOff(task, dishesId);

    const saved = applyTaskSave(
      halfDone,
      {
        id: task.id,
        editEventId: null,
        stepChanges: {
          groups: { added: [], changed: [], deletedIds: [] },
          steps: { added: [], changed: [], deletedIds: [floorId] },
        },
      },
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

  it('puts back the status, the steps, and the counts when an extra completion is undone', () => {
    const task = toCleanKitchen({
      status: 'started',
      due: { date: '2026-12-20', time: null, isOptional: false },
      repeat: { ...daily, ends: { type: 'afterCount', count: 30, completedCount: 4 } },
      postponeCount: 1,
      completionCount: 4,
      lastCompletedAt: '2026-12-16T08:00:00.000Z',
      extraCompletions: true,
    });
    const { task: halfDone } = checkOff(task, dishesId, 120);

    const undo = undoOf(complete(halfDone));

    expect(undo).toMatchObject({ type: 'undone', task: halfDone });
  });
});
