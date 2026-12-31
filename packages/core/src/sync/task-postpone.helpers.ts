import { toUserDate } from '../day-and-time/user-date.helpers';
import { toDueHere } from '../task/due-zone.helpers';
import type { NextDateMove } from '../task/next-date.domain';
import { toNextDate } from '../task/next-date.helpers';
import { isPostponement } from '../task/postpone.helpers';
import type { UpdateTaskRequest } from '../task/task-request.domain';
import type { CompletionMoment, Due, Task } from '../task/task.domain';
import type { DeviceMoment } from './device-changes.domain';

export function withPostponeChange(
  before: Task,
  request: UpdateTaskRequest,
  { history, now }: Pick<DeviceMoment, 'history' | 'now'>
): UpdateTaskRequest {
  const [first, ...later] = history;

  if (first === undefined || request.due === undefined || request.postponeChange !== undefined) {
    return request;
  }

  const moment: CompletionMoment = { history: [first, ...later], now };
  return isDuePostponed(before.due, request.due, moment)
    ? { ...request, postponeChange: 1 }
    : request;
}

export function toNextDateRequest(
  before: Task,
  { history, now }: Pick<DeviceMoment, 'history' | 'now'>
): NextDateMove {
  const [first, ...later] = history;

  if (first === undefined) {
    return { type: 'none' };
  }

  const moment: CompletionMoment = { history: [first, ...later], now };
  const next = toNextDate(before, moment);

  if (next.type === 'none') {
    return next;
  }

  const { dueDate } = next;
  const request = { id: before.id, dueDate };
  const nextDue = before.due === null ? null : { ...before.due, date: dueDate };
  const isPostponed = isDuePostponed(before.due, nextDue, moment);
  return { type: 'found', request: isPostponed ? { ...request, postponeChange: 1 } : request };
}

function isDuePostponed(before: Due | null, after: Due | null, moment: CompletionMoment): boolean {
  const today = toUserDate(moment.history, moment.now);
  const beforeHere = before === null ? null : toDueHere(before, moment);
  const afterHere = after === null ? null : toDueHere(after, moment);
  return isPostponement(beforeHere, afterHere, today);
}
