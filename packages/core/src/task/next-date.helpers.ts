import { toFirstDayOfWeekAt, toUserDate } from '../day-and-time/user-date.helpers';
import type { NextDate, NextDateResult } from './next-date.domain';
import { toNextOccurrence } from './next-occurrence.helpers';
import { toUncountedRepeat } from './optional-due.helpers';
import { toPostponeCount } from './postpone.helpers';
import { isEndOnOrAfterDue, isRepeatComingDue } from './repeat-coming-due.helpers';
import { isLockedStatus } from './task-lock.helpers';
import { toFreshSteps } from './task-progress.helpers';
import type { NextDateRequest } from './task-request.domain';
import type { CompletionMoment, Task } from './task.domain';

export function toNextDate(
  { due, repeat, status }: Pick<Task, 'due' | 'repeat' | 'status'>,
  { history, now }: CompletionMoment
): NextDate {
  if (due === null || repeat === null || isLockedStatus(status)) {
    return { type: 'none' };
  }

  const next = toNextOccurrence({
    repeat: toUncountedRepeat(repeat),
    dueDate: due.date,
    today: toUserDate(history, now),
    firstDayOfWeek: toFirstDayOfWeekAt(history, now),
  });
  return next.type === 'ended' ? { type: 'none' } : { type: 'found', dueDate: next.dueDate };
}

export function moveToNextDate(
  task: Task,
  { dueDate, postponeChange }: Pick<NextDateRequest, 'dueDate' | 'postponeChange'>
): NextDateResult {
  if (isLockedStatus(task.status)) {
    return { type: 'refused', refusal: 'taskLocked' };
  }

  const kept = task.due ?? { time: null, isOptional: false };
  const due = { ...kept, date: dueDate };
  const schedule = { due, repeat: task.repeat };

  if (!isRepeatComingDue(schedule) || !isEndOnOrAfterDue(schedule)) {
    return { type: 'refused', refusal: 'repeatDoesNotFit' };
  }

  const status = task.status === 'started' ? 'ready' : task.status;
  const steps = toFreshSteps(task.steps);
  const postponeCount = toPostponeCount(task, { dueDate, change: postponeChange });
  return { type: 'moved', task: { ...task, status, steps, due, postponeCount } };
}
