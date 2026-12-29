import { describe, expect, it } from 'vitest';

import { toNextDateRequest } from '../../src/sync/task-postpone.helpers';
import { toCompletionUndo } from '../../src/task/completion-undo.helpers';
import { moveToNextDate } from '../../src/task/next-date.helpers';
import { toMoment } from '../_fixtures/task/device-moment';
import { moveToNextDueDate } from '../_fixtures/task/due-move';
import { toCleanKitchen } from '../_fixtures/task/task-completion';

const friday = '2026-12-18T12:00:00.000Z';
const [dishes, floor] = toCleanKitchen().steps;

if (dishes === undefined || floor === undefined) {
  throw new Error('Expected two steps');
}

describe('moving a recurring task to its next due date', () => {
  it('moves "Push-ups" with "Keep them all" from Monday to Wednesday, which is still overdue, and does not count it as postponed', () => {
    const task = toCleanKitchen({
      title: 'Push-ups',
      due: { date: '2026-12-14', time: null, isOptional: false },
      steps: [
        { ...dishes, status: 'done', timeSpentSeconds: 60 },
        floor,
        { ...floor, id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e03', title: 'Trash' },
      ],
      repeat: {
        type: 'dueDates',
        ifMissed: 'oweAll',
        rule: { frequency: 'weekly', interval: 1, days: ['monday', 'wednesday', 'friday'] },
        ends: { type: 'never' },
      },
    });

    const moved = moveToNextDueDate(task, friday);

    expect(moved.task).toMatchObject({
      due: { date: '2026-12-16' },
      steps: [
        { status: 'ready', timeSpentSeconds: null },
        { status: 'ready' },
        { status: 'ready' },
      ],
      completionCount: 0,
      lastCompletedAt: null,
    });
    expect(moved.task.postponeCount ?? 0).toBe(0);
  });

  it('keeps the due time and the optional setting', () => {
    const task = toCleanKitchen({
      due: { date: '2026-12-18', time: '07:00', isOptional: true },
      repeat: {
        type: 'dueDates',
        ifMissed: 'oweAll',
        rule: { frequency: 'daily', interval: 1, skipWeekends: false },
        ends: { type: 'never' },
      },
    });

    const moved = moveToNextDueDate(task, friday);

    expect(moved.task.due).toEqual({ date: '2026-12-19', time: '07:00', isOptional: true });
  });

  it('moves "Push-ups" with "Keep just one" from Monday to next Monday, and counts it as postponed', () => {
    const task = toCleanKitchen({
      title: 'Push-ups',
      due: { date: '2026-12-14', time: null, isOptional: false },
      steps: [{ ...dishes, status: 'done' }, floor],
      repeat: {
        type: 'dueDates',
        ifMissed: 'stayOverdue',
        rule: { frequency: 'weekly', interval: 1, days: ['monday', 'wednesday', 'friday'] },
        ends: { type: 'never' },
      },
    });

    const moved = moveToNextDueDate(task, friday);

    expect(moved.task).toMatchObject({
      due: { date: '2026-12-21' },
      steps: [{ status: 'ready' }, { status: 'ready' }],
      postponeCount: 1,
    });
  });

  it('has no next date for "Watch the lecture" on the last of its specific dates', () => {
    const task = toCleanKitchen({
      title: 'Watch the lecture',
      due: { date: '2026-12-18', time: null, isOptional: false },
      repeat: {
        type: 'specificDates',
        dates: ['2026-12-16', '2026-12-18'],
      },
    });

    expect(toNextDateRequest(task, toMoment(friday))).toEqual({ type: 'none' });
  });

  it('counts a repeat by completion date from today', () => {
    const task = toCleanKitchen({
      due: { date: '2026-12-14', time: null, isOptional: false },
      repeat: {
        type: 'completionDate',
        interval: 7,
        unit: 'days',
        ends: { type: 'never' },
      },
    });

    expect(moveToNextDueDate(task, friday).task.due?.date).toBe('2026-12-25');
  });

  it('uses up nothing of "ends after 3 times" with 2 done', () => {
    const task = toCleanKitchen({
      due: { date: '2026-12-18', time: null, isOptional: false },
      repeat: {
        type: 'dueDates',
        ifMissed: 'oweAll',
        rule: { frequency: 'daily', interval: 1, skipWeekends: false },
        ends: { type: 'afterCount', count: 3, completedCount: 2 },
      },
    });

    expect(moveToNextDueDate(task, friday).task).toMatchObject({
      due: { date: '2026-12-19' },
      repeat: { ends: { type: 'afterCount', count: 3, completedCount: 2 } },
    });
  });

  it('makes a Started task Ready, and an undo brings back its date, status, progress, and count', () => {
    const task = toCleanKitchen({
      status: 'started',
      due: { date: '2026-12-18', time: null, isOptional: false },
      steps: [{ ...dishes, status: 'done', timeSpentSeconds: 60 }, floor],
      repeat: {
        type: 'dueDates',
        ifMissed: 'oweAll',
        rule: { frequency: 'daily', interval: 1, skipWeekends: false },
        ends: { type: 'never' },
      },
    });

    const moved = moveToNextDueDate(task, friday);
    const undo = toCompletionUndo(moved.task, moved.completion);

    expect(moved.task).toMatchObject({ status: 'ready', postponeCount: 1 });
    expect(undo).toMatchObject({
      type: 'undone',
      task: {
        status: 'started',
        due: { date: '2026-12-18' },
        steps: [{ status: 'done', timeSpentSeconds: 60 }, { status: 'ready' }],
        postponeCount: 0,
      },
    });
  });

  it('is refused for a Done task, and for a date after the end date of the repeat', () => {
    const due = { date: '2026-12-18', time: null, isOptional: false };
    const done = toCleanKitchen({ status: 'done', due });
    const ending = toCleanKitchen({
      due,
      repeat: {
        type: 'dueDates',
        ifMissed: 'oweAll',
        rule: { frequency: 'daily', interval: 1, skipWeekends: false },
        ends: { type: 'onDate', date: '2026-12-18' },
      },
    });

    expect(moveToNextDate(done, { dueDate: '2026-12-19' })).toEqual({
      type: 'refused',
      refusal: 'taskLocked',
    });
    expect(moveToNextDate(ending, { dueDate: '2026-12-19' })).toEqual({
      type: 'refused',
      refusal: 'repeatDoesNotFit',
    });
  });
});
