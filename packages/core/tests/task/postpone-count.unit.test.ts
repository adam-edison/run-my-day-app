import { describe, expect, it } from 'vitest';

import { applyTaskCompletion, applyTaskSave } from '../../src/sync/task-device-changes.helpers';
import { toCompletionUndo } from '../../src/task/completion-undo.helpers';
import { toCurrentTask } from '../../src/task/optional-due.helpers';
import { isPostponement } from '../../src/task/postpone.helpers';
import { toMoment } from '../_fixtures/task/device-moment';
import { moveDue } from '../_fixtures/task/due-move';
import { complete, toCleanKitchen } from '../_fixtures/task/task-completion';

describe('postpone count of a task', () => {
  it('counts "Pay rent" as postponed twice when it moves on two days that it is due, and goes back to 0 on completion', () => {
    const task = toCleanKitchen({
      title: 'Pay rent',
      due: { date: '2026-12-16', time: null, isOptional: false },
    });

    const first = moveDue(task, '2026-12-17', '2026-12-16T12:00:00.000Z');
    const second = moveDue(first.task, '2026-12-20', '2026-12-16T13:00:00.000Z');
    const third = moveDue(second.task, '2026-12-21', '2026-12-20T12:00:00.000Z');
    const completed = applyTaskCompletion(
      third.task,
      { id: task.id },
      toMoment('2026-12-21T12:00:00.000Z')
    );

    expect(first.task.postponeCount).toBe(1);
    expect(second.task.postponeCount).toBe(1);
    expect(third.task.postponeCount).toBe(2);
    expect(completed).toMatchObject({ type: 'changed', task: { postponeCount: 0 } });
  });

  it('counts a move from today or an earlier day to a later day, and no other move', () => {
    const today = '2026-12-16';

    expect(isPostponement({ date: '2026-12-16' }, { date: '2026-12-17' }, today)).toBe(true);
    expect(isPostponement({ date: '2026-12-10' }, { date: '2026-12-17' }, today)).toBe(true);
    expect(isPostponement({ date: '2026-12-10' }, { date: '2026-12-16' }, today)).toBe(false);
    expect(isPostponement({ date: '2026-12-20' }, { date: '2026-12-25' }, today)).toBe(false);
    expect(isPostponement({ date: '2026-12-16' }, null, today)).toBe(false);
    expect(isPostponement(null, { date: '2026-12-17' }, today)).toBe(false);
  });

  it('does not count a move again when another device already moved the task to the same day', () => {
    const task = toCleanKitchen({
      due: { date: '2026-12-17', time: null, isOptional: false },
      postponeCount: 1,
    });
    const change = { id: task.id, postponeChange: 1 as const, editEventId: null };
    const moment = toMoment('2026-12-16T12:00:00.000Z');

    const sameDay = applyTaskSave(
      task,
      { ...change, due: { date: '2026-12-17', time: '10:00', isOptional: false } },
      moment
    );
    const laterDay = applyTaskSave(
      task,
      { ...change, due: { date: '2026-12-18', time: null, isOptional: false } },
      moment
    );

    expect(sameDay).toMatchObject({ type: 'changed', task: { postponeCount: 1 } });
    expect(laterDay).toMatchObject({ type: 'changed', task: { postponeCount: 2 } });
  });

  it('stays the same when a daily task with "Skip it" moves on by itself', () => {
    const task = toCleanKitchen({
      due: { date: '2026-12-16', time: null, isOptional: true },
      repeat: {
        type: 'dueDates',
        ifMissed: 'oweAll',
        rule: { frequency: 'daily', interval: 1, skipWeekends: false },
        ends: { type: 'never' },
      },
      postponeCount: 2,
    });

    const current = toCurrentTask(task, {
      history: [
        {
          effectiveFrom: '2026-01-01T00:00:00.000Z',
          dayStartsAt: '04:00',
          timeZoneMode: 'fixed',
          timeZone: 'UTC',
          firstDayOfWeek: 'monday',
        },
      ],
      now: '2026-12-18T12:00:00.000Z',
    });

    expect(current).toMatchObject({ due: { date: '2026-12-18' }, postponeCount: 2 });
  });

  it('takes the count back when a move is undone, and brings it back when a completion is undone', () => {
    const task = toCleanKitchen({
      due: { date: '2026-12-16', time: null, isOptional: false },
      postponeCount: 2,
    });

    const moved = moveDue(task, '2026-12-17', '2026-12-16T12:00:00.000Z');
    const undoneMove = toCompletionUndo(moved.task, moved.completion);
    const completed = complete(task);
    const undoneCompletion = toCompletionUndo(completed.task, completed.completion);

    expect(moved.task.postponeCount).toBe(3);
    expect(undoneMove).toMatchObject({
      type: 'undone',
      task: { postponeCount: 2, due: { date: '2026-12-16' } },
    });
    expect(completed.task.postponeCount).toBe(0);
    expect(undoneCompletion).toMatchObject({ type: 'undone', task: { postponeCount: 2 } });
  });
});
