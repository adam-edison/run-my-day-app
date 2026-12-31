import { toLoopsLeft, toRoundCounts } from '../task/step-loops.helpers';
import { toTaskEstimateSeconds } from '../task/task-estimate.helpers';
import { isPlayedOn } from '../task/task-day.helpers';
import { isLockedStatus } from '../task/task-lock.helpers';
import type { DayMoment, Step, Task } from '../task/task.domain';
import type { LimitedTasks, TooLongStep } from './task-view-limit.domain';
import type { TaskViewLimit } from './task-view.domain';

const SECONDS_PER_MINUTE = 60;

const limitUnitTexts: Record<TaskViewLimit['unit'], [one: string, several: string]> = {
  tasks: ['task', 'tasks'],
  minutes: ['min', 'min'],
};

export function toTasksWithinLimit<ViewTask extends Task>(
  tasks: ViewTask[],
  limit: TaskViewLimit | null
): ViewTask[] {
  return toLimitedTasks(tasks, limit).tasks;
}

export function listPlayedTasks<ViewTask extends Task>(
  tasks: ViewTask[],
  moment: DayMoment
): ViewTask[] {
  return tasks.filter(task => isPlayedOn(task, moment));
}

export function toLimitedTasks<ViewTask extends Task>(
  tasks: ViewTask[],
  limit: TaskViewLimit | null
): LimitedTasks<ViewTask> {
  if (limit === null) {
    return { tasks, isReached: false };
  }

  if (limit.unit === 'tasks') {
    return { tasks: tasks.slice(0, limit.count), isReached: tasks.length >= limit.count };
  }

  let secondsLeft = toLimitSeconds(limit);
  const within = tasks.filter(task => {
    const isTimeLeft = secondsLeft > 0;
    secondsLeft -= toSecondsLeft(task);
    return isTimeLeft;
  });
  return { tasks: within, isReached: secondsLeft <= 0 };
}

export function toFittingTasks<ViewTask extends Task>(
  tasks: ViewTask[],
  limit: TaskViewLimit
): ViewTask[] {
  if (limit.unit === 'tasks') {
    return tasks.slice(0, limit.count);
  }

  let secondsLeft = toLimitSeconds(limit);
  const firstOver = tasks.findIndex(task => {
    secondsLeft -= toSecondsLeft(task);
    return secondsLeft < 0;
  });
  return firstOver === -1 ? tasks : tasks.slice(0, firstOver);
}

export function isLongerThanLimit(task: Task, limit: TaskViewLimit | null): boolean {
  const isCounted = limit?.unit === 'minutes' && !isLockedStatus(task.status);
  return isCounted && toSecondsLeft(task) > toLimitSeconds(limit);
}

export function listTooLongSteps(task: Task, limit: TaskViewLimit | null): TooLongStep[] {
  if (limit?.unit !== 'minutes' || isLockedStatus(task.status)) {
    return [];
  }

  const steps = listOpenSteps(task).map(step => ({
    taskId: task.id,
    taskTitle: task.title,
    stepId: step.id,
    stepTitle: step.title,
    estimateSeconds: toLongestSeconds(step, task),
  }));
  return steps.filter(step => step.estimateSeconds > toLimitSeconds(limit));
}

export function toFittingLimit(tasks: Task[]): TaskViewLimit {
  const longest = Math.max(...tasks.map(toSecondsLeft));
  return { unit: 'minutes', count: Math.ceil(longest / SECONDS_PER_MINUTE) };
}

export function toLimitSeconds({ count }: TaskViewLimit): number {
  return count * SECONDS_PER_MINUTE;
}

export function toLimitText(limit: TaskViewLimit): string {
  return `${limit.count} ${toLimitUnitText(limit)}`;
}

export function toLimitUnitText({ unit, count }: TaskViewLimit): string {
  const [one, several] = limitUnitTexts[unit];
  return count === 1 ? one : several;
}

export function toSecondsLeft(task: Task): number {
  const { steps, groups, status } = task;

  if (isLockedStatus(status)) {
    return toTaskEstimateSeconds(steps, groups);
  }

  return listOpenSteps(task).reduce((total, step) => {
    const counts = toRoundCounts(step.groupId, groups);
    const loopsAfterThis = toLoopsLeft(step, counts) - 1;
    return total + toOpenSeconds(step) + loopsAfterThis * toCountedSeconds(step);
  }, 0);
}

function toLongestSeconds(step: Step, { groups }: Task): number {
  const counts = toRoundCounts(step.groupId, groups);
  return toLoopsLeft(step, counts) > 1 ? toCountedSeconds(step) : toOpenSeconds(step);
}

function toOpenSeconds(step: Step): number {
  return Math.max(0, toCountedSeconds(step) - (step.elapsedSeconds ?? 0));
}

function toCountedSeconds({ runsInBackground, estimateSeconds }: Step): number {
  return runsInBackground === true ? 0 : estimateSeconds;
}

function listOpenSteps({ steps, groups }: Task): Step[] {
  return steps.filter(step => {
    const counts = toRoundCounts(step.groupId, groups);
    return step.status !== 'done' && toLoopsLeft(step, counts) > 0;
  });
}
