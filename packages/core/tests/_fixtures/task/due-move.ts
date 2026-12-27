import { applyNextDate, applyTaskSave } from '../../../src/sync/task-device-changes.helpers';
import { toNextDateRequest, withPostponeChange } from '../../../src/sync/task-postpone.helpers';
import type { Task } from '../../../src/task/task';
import { toTaskProgress } from '../../../src/task/task-progress.helpers';
import { toMoment } from './device-moment';

export function moveDue(before: Task, date: string, now: string) {
  const moment = toMoment(now);
  const due = { time: null, isOptional: false, ...before.due, date };
  const request = withPostponeChange(before, { id: before.id, due, editEventId: null }, moment);
  return toMove(before, applyTaskSave(before, request, moment));
}

export function moveToNextDueDate(before: Task, now: string) {
  const move = toNextDateRequest(before, toMoment(now));

  if (move.type === 'none') {
    throw new Error('Expected a next due date');
  }

  return toMove(before, applyNextDate(before, move.request));
}

function toMove(before: Task, result: ReturnType<typeof applyTaskSave>) {
  if (result.type !== 'changed') {
    throw new Error(`Expected a changed task instead of ${result.type}`);
  }

  const completion = { before: toTaskProgress(before), after: toTaskProgress(result.task) };
  return { task: result.task, completion };
}
