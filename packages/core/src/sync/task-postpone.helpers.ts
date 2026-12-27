import { toUserDate } from '../day-and-time/user-date.helpers';
import type { NextDateMove } from '../task/next-date.domain';
import { toNextDate } from '../task/next-date.helpers';
import { isPostponement } from '../task/postpone.helpers';
import type { UpdateTaskRequest } from '../task/task-request.domain';
import type { CompletionMoment, Task } from '../task/task.domain';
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

  const today = toUserDate([first, ...later], now);
  return isPostponement(before.due, request.due, today)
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
  const today = toUserDate(moment.history, now);
  const request = { id: before.id, dueDate };
  const isPostponed = isPostponement(before.due, { date: dueDate }, today);
  return { type: 'found', request: isPostponed ? { ...request, postponeChange: 1 } : request };
}
