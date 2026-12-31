import { describe, expect, it } from 'vitest';

import { applyTaskCompletion, applyTaskSave } from '../../src/sync/task-device-changes.helpers';
import { toCompletionUndo } from '../../src/task/completion-undo.helpers';
import { toTaskProgress } from '../../src/task/task-progress.helpers';
import { toCleanKitchen } from '../_fixtures/task/task-completion';
import { toZoneMoment } from '../_fixtures/task/zone-moment';

describe('the time zone of a due time after other changes', () => {
  it('stays when a weekly task and a task on listed dates move to their next due date', () => {
    const due = { date: '2026-12-22', time: '09:00', timeZone: 'Asia/Tokyo', isOptional: false };
    const weekly = toCleanKitchen({
      due,
      repeat: {
        type: 'dueDates',
        ifMissed: 'oweAll',
        rule: { frequency: 'weekly', interval: 1, days: ['tuesday'] },
        ends: { type: 'never' },
      },
    });
    const listed = toCleanKitchen({
      due,
      repeat: { type: 'specificDates', dates: ['2026-12-22', '2026-12-26'] },
    });
    const moment = toZoneMoment('America/New_York', '2026-12-22T01:00:00.000Z');

    const nextWeekly = applyTaskCompletion(weekly, { id: weekly.id }, moment);
    const nextListed = applyTaskCompletion(listed, { id: listed.id }, moment);

    expect(nextWeekly).toMatchObject({ task: { due: { ...due, date: '2026-12-29' } } });
    expect(nextListed).toMatchObject({ task: { due: { ...due, date: '2026-12-26' } } });
  });

  it('comes back with the due date when a completion is undone', () => {
    const due = { date: '2026-12-22', time: '09:00', timeZone: 'Asia/Tokyo', isOptional: false };
    const task = toCleanKitchen({
      due,
      repeat: {
        type: 'dueDates',
        ifMissed: 'oweAll',
        rule: { frequency: 'daily', interval: 1, skipWeekends: false },
        ends: { type: 'never' },
      },
    });
    const moment = toZoneMoment('America/New_York', '2026-12-22T01:00:00.000Z');

    const result = applyTaskCompletion(task, { id: task.id }, moment);
    const completed = result.type === 'changed' ? result.task : task;
    const completion = { before: toTaskProgress(task), after: toTaskProgress(completed) };

    expect(completed.due).toEqual({ ...due, date: '2026-12-23' });
    expect(toCompletionUndo(completed, completion)).toMatchObject({ task: { due } });
  });

  it('is kept when another device changes only the title', () => {
    const due = { date: '2026-12-22', time: '09:00', isOptional: false };
    const task = toCleanKitchen({ due });
    const moment = toZoneMoment('America/New_York', '2026-12-21T12:00:00.000Z');
    const zoneChange = {
      id: task.id,
      due: { ...due, timeZone: 'Asia/Tokyo' },
      editEventId: null,
    };
    const titleChange = { id: task.id, title: 'Tidy kitchen', editEventId: null };

    const withZone = applyTaskSave(task, zoneChange, moment);
    const withBoth = applyTaskSave(
      withZone.type === 'changed' ? withZone.task : task,
      titleChange,
      moment
    );

    expect(withBoth).toMatchObject({
      type: 'changed',
      task: { title: 'Tidy kitchen', due: { ...due, timeZone: 'Asia/Tokyo' } },
    });
  });
});
