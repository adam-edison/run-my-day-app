import { Temporal } from 'temporal-polyfill';

import type { DayAndTimeHistory } from '../day-and-time/day-and-time.domain';
import { toUserDate } from '../day-and-time/user-date.helpers';
import { toCompletionRecord } from '../task/completion-record.helpers';
import { toDueHere } from '../task/due-zone.helpers';
import { completeAllSteps, restartRecurringTask } from '../task/task-progress.helpers';
import { toStepInterrupted } from '../task/step-interrupt.helpers';
import type { InterruptStepRequest } from '../task/task-change.domain';
import type { Task, TaskStatus } from '../task/task.domain';

const runnableStatuses = new Set<TaskStatus>(['ready', 'started']);

export function isTaskPlaying(task: Task, history: DayAndTimeHistory, now: string): boolean {
  if (!isTaskRunnable(task)) {
    return false;
  }

  if (task.due === null) {
    return true;
  }

  const today = toUserDate(history, now);
  const { date } = toDueHere(task.due, { history, now });
  return Temporal.PlainDate.compare(date, today) <= 0;
}

export function toCompletedTask(task: Task, history: DayAndTimeHistory, now: string): Task {
  const steps = completeAllSteps(task.steps, task.groups);
  const completion = toCompletionRecord(task, 'done', now);
  const done = { ...task, steps, status: 'done' as const, ...completion };
  return restartRecurringTask(done, { history, now });
}

export function toInterruptedTask(task: Task, request: InterruptStepRequest): Task {
  const interrupted = toStepInterrupted(task, request);
  return interrupted.type === 'progress'
    ? { ...task, steps: interrupted.steps, status: interrupted.status }
    : task;
}

function isTaskRunnable(task: Task): boolean {
  return runnableStatuses.has(task.status);
}
