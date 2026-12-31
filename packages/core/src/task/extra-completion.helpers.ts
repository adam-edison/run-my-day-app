import { toUserDate } from '../day-and-time/user-date.helpers';
import { toDueHere } from './due-zone.helpers';
import type { CompletedTask } from './extra-completion.domain';
import { isAfter } from './next-occurrence.helpers';
import { restartRecurringTask, toFreshSteps } from './task-progress.helpers';
import type { CompletionMoment, Task } from './task.domain';

export function isTaskDue({ due }: Pick<Task, 'due'>, moment: CompletionMoment): boolean {
  if (due === null) {
    return false;
  }

  const today = toUserDate(moment.history, moment.now);
  return !isAfter(toDueHere(due, moment).date, today);
}

export function isCompletedEarly(
  task: Pick<Task, 'due' | 'extraCompletions'>,
  moment: CompletionMoment
): boolean {
  return task.extraCompletions === true && !isTaskDue(task, moment);
}

export function isExtraCompletion(
  { before, completed, isExtra }: CompletedTask,
  moment: CompletionMoment
): boolean {
  const isCompletion = before.status !== 'done' && completed.status === 'done';
  return isCompletion && (isExtra === true || isCompletedEarly(completed, moment));
}

export function restartCompletedTask(completion: CompletedTask, moment: CompletionMoment): Task {
  return isExtraCompletion(completion, moment)
    ? toTaskAfterExtraCompletion(completion)
    : restartRecurringTask(completion.completed, moment);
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
