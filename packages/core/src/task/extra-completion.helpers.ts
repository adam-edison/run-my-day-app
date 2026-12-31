import { toUserDate } from '../day-and-time/user-date.helpers';
import { toDueHere } from './due-zone.helpers';
import type { CompletedTask, CompletionDay } from './extra-completion.domain';
import { isAfter } from './next-occurrence.helpers';
import { restartRecurringTask, toFreshSteps } from './task-progress.helpers';
import type { CompletionMoment, Task } from './task.domain';

export function isTaskDue({ due }: Pick<Task, 'due'>, { history, now }: CompletionDay): boolean {
  const [first, ...later] = history;

  if (due === null || first === undefined) {
    return due !== null;
  }

  const moment: CompletionMoment = { history: [first, ...later], now };
  const today = toUserDate(moment.history, now);
  return !isAfter(toDueHere(due, moment).date, today);
}

export function isCompletedEarly(
  task: Pick<Task, 'due' | 'extraCompletions'>,
  moment: CompletionDay
): boolean {
  return task.extraCompletions === true && !isTaskDue(task, moment);
}

export function isCompleted({ before, completed }: CompletedTask): boolean {
  return before.status !== 'done' && completed.status === 'done';
}

export function isExtraCompletion(completion: CompletedTask, moment: CompletionDay): boolean {
  const { completed, isExtra } = completion;
  return isCompleted(completion) && (isExtra === true || isCompletedEarly(completed, moment));
}

export function restartCompletedTask(completion: CompletedTask, moment: CompletionDay): Task {
  const [first, ...later] = moment.history;

  if (isExtraCompletion(completion, moment)) {
    return toTaskAfterExtraCompletion(completion);
  }

  return first === undefined
    ? completion.completed
    : restartRecurringTask(completion.completed, { history: [first, ...later], now: moment.now });
}

function toTaskAfterExtraCompletion({ before, completed }: CompletedTask): Task {
  return {
    ...completed,
    status: 'ready',
    steps: toFreshSteps(completed.steps),
    postponeCount: before.postponeCount,
    statusBeforeDone: undefined,
  };
}
