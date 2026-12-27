import { describe, expect, it } from 'vitest';

import { toCompletionUndo } from '../../src/task/completion-undo.helpers';
import { toTaskProgress } from '../../src/task/task-progress.helpers';
import { moveDue } from '../_fixtures/task/due-move';
import { checkOff, complete, toCleanKitchen } from '../_fixtures/task/task-completion';

const dishesId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e01';
const now = '2026-12-16T12:00:00.000Z';

describe('undoing one date move or one archive of a task', () => {
  it('puts back the date, and keeps a title and a done step that changed after the move', () => {
    const task = toCleanKitchen({ due: { date: '2026-12-16', time: null, isOptional: false } });
    const moved = moveDue(task, '2026-12-17', now);
    const later = checkOff({ ...moved.task, title: 'Clean the kitchen' }, dishesId);

    const undo = toCompletionUndo(later.task, moved.completion);

    expect(undo).toMatchObject({
      type: 'undone',
      task: {
        title: 'Clean the kitchen',
        due: { date: '2026-12-16' },
        steps: [{ status: 'done' }, { status: 'ready' }],
      },
    });
  });

  it('puts back a date and a repeat that were removed', () => {
    const due = { date: '2026-12-16', time: null, isOptional: false };
    const repeat = {
      type: 'dueDates' as const,
      ifMissed: 'oweAll' as const,
      rule: { frequency: 'daily' as const, interval: 1, skipWeekends: false },
      ends: { type: 'afterCount' as const, count: 5, completedCount: 2 },
    };
    const task = toCleanKitchen({ due, repeat });
    const removed = { ...task, due: null, repeat: null };
    const completion = { before: toTaskProgress(task), after: toTaskProgress(removed) };

    expect(toCompletionUndo(removed, completion)).toMatchObject({
      type: 'undone',
      task: { due, repeat },
    });
  });

  it('is refused when the task was completed after the move', () => {
    const task = toCleanKitchen({ due: { date: '2026-12-16', time: null, isOptional: false } });
    const moved = moveDue(task, '2026-12-17', now);
    const completed = complete(moved.task);

    expect(toCompletionUndo(completed.task, moved.completion)).toEqual({
      type: 'refused',
      refusal: 'undoOutdated',
    });
  });

  it('gives an archived task the status that it had, and is refused after another device restored it', () => {
    const done = complete(toCleanKitchen()).task;
    const archived = { ...done, status: 'archived' as const };
    const completion = { before: toTaskProgress(done), after: toTaskProgress(archived) };

    expect(toCompletionUndo(archived, completion)).toMatchObject({
      type: 'undone',
      task: { status: 'done', completionCount: 1, steps: [{ status: 'done' }, { status: 'done' }] },
    });
    expect(toCompletionUndo({ ...done, status: 'ready' }, completion)).toEqual({
      type: 'refused',
      refusal: 'undoOutdated',
    });
  });
});
