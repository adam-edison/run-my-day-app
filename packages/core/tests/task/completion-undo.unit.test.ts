import { describe, expect, it } from 'vitest';

import { toCompletionUndo } from '../../src/task/completion-undo.helpers';
import { checkOff, complete, toCleanKitchen } from '../_fixtures/task/task-completion';

const dishesId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e01';
const floorId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e02';

describe('undoing one completion of a task', () => {
  it('keeps the step that the other device checked off, and opens the finished task again', () => {
    const phone = checkOff(toCleanKitchen(), dishesId);
    const laptop = checkOff(phone.task, floorId);

    const undo = toCompletionUndo(laptop.task, phone.completion);

    expect(laptop.task.status).toBe('done');
    expect(undo).toMatchObject({
      type: 'undone',
      isReopened: true,
      changedStepIds: [dishesId],
      task: {
        status: 'ready',
        lastCompletedAt: null,
        completionCount: 0,
        steps: [{ status: 'ready' }, { status: 'done' }],
      },
    });
  });

  it('keeps a step that was already done before the whole task was completed', () => {
    const floor = checkOff(toCleanKitchen(), floorId);
    const completed = complete(floor.task);

    const undo = toCompletionUndo(completed.task, completed.completion);

    expect(undo).toMatchObject({
      type: 'undone',
      task: { status: 'ready', steps: [{ status: 'ready' }, { status: 'done' }] },
    });
  });

  it('keeps a title and a due date that changed after the completion', () => {
    const completed = complete(toCleanKitchen());
    const due = { date: '2026-12-20', time: null, isOptional: false };
    const changed = { ...completed.task, title: 'Clean the kitchen', due };

    const undo = toCompletionUndo(changed, completed.completion);

    expect(undo).toMatchObject({
      type: 'undone',
      task: { title: 'Clean the kitchen', due, status: 'ready', completionCount: 0 },
    });
  });

  it('puts back the due date that the completion of a recurring task moved', () => {
    const due = { date: '2026-12-17', time: null, isOptional: false };
    const repeat = {
      type: 'dueDates' as const,
      ifMissed: 'oweAll' as const,
      rule: { frequency: 'daily' as const, interval: 1, skipWeekends: false },
      ends: { type: 'never' as const },
    };
    const completed = complete(toCleanKitchen({ due, repeat }));

    const undo = toCompletionUndo(completed.task, completed.completion);

    expect(completed.task.due?.date).toBe('2026-12-18');
    expect(undo).toMatchObject({ type: 'undone', task: { due, repeat, completionCount: 0 } });
  });

  it('keeps a repeat that changed after the completion, and puts back only the due date', () => {
    const due = { date: '2026-12-17', time: null, isOptional: false };
    const base = { type: 'dueDates' as const, ifMissed: 'oweAll' as const };
    const daily = {
      ...base,
      rule: { frequency: 'daily' as const, interval: 1, skipWeekends: false },
      ends: { type: 'afterCount' as const, count: 5, completedCount: 0 },
    };
    const weekly = {
      ...base,
      rule: { frequency: 'weekly' as const, interval: 1, days: ['thursday' as const] },
      ends: { type: 'afterCount' as const, count: 8, completedCount: 1 },
    };
    const completed = complete(toCleanKitchen({ due, repeat: daily }));

    const undo = toCompletionUndo({ ...completed.task, repeat: weekly }, completed.completion);

    expect(undo).toMatchObject({
      type: 'undone',
      task: { due, repeat: { ...weekly, ends: { ...weekly.ends, completedCount: 0 } } },
    });
  });

  it('is refused after the recurring task was completed again', () => {
    const due = { date: '2026-12-17', time: null, isOptional: false };
    const repeat = {
      type: 'dueDates' as const,
      ifMissed: 'oweAll' as const,
      rule: { frequency: 'daily' as const, interval: 1, skipWeekends: false },
      ends: { type: 'never' as const },
    };
    const first = complete(toCleanKitchen({ due, repeat }));
    const second = complete(first.task);

    const undo = toCompletionUndo(second.task, first.completion);

    expect(undo).toEqual({ type: 'refused', refusal: 'undoOutdated' });
  });

  it('is refused after the other device archived the task', () => {
    const completed = complete(toCleanKitchen());

    const undo = toCompletionUndo({ ...completed.task, status: 'archived' }, completed.completion);

    expect(undo).toEqual({ type: 'refused', refusal: 'taskLocked' });
  });
});
