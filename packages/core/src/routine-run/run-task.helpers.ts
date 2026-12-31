import type { DayAndTimeHistory } from '../day-and-time/day-and-time.domain';
import { toCompletionRecord } from '../task/completion-record.helpers';
import { isTaskDue, restartCompletedTask } from '../task/extra-completion.helpers';
import { completeAllSteps } from '../task/task-progress.helpers';
import type { Task, TaskStatus } from '../task/task.domain';

const runnableStatuses = new Set<TaskStatus>(['ready', 'started']);

export function isTaskRunnable(task: Task): boolean {
  return runnableStatuses.has(task.status);
}

export function isTaskPlaying(task: Task, history: DayAndTimeHistory, now: string): boolean {
  const isAnyDay = task.due === null || task.extraCompletions === true;
  return isTaskRunnable(task) && (isAnyDay || isTaskDue(task, { history, now }));
}

export function toCompletedTask(task: Task, history: DayAndTimeHistory, now: string): Task {
  const steps = completeAllSteps(task.steps, task.groups);
  const completion = toCompletionRecord(task, 'done', now);
  const completed = { ...task, steps, status: 'done' as const, ...completion };
  return restartCompletedTask({ before: task, completed }, { history, now });
}
