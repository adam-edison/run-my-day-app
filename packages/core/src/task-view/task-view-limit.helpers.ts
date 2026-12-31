import { listNextStep } from '../task/next-step.helpers';
import { toLoopsLeft, toRoundCounts } from '../task/step-loops.helpers';
import { toTaskEstimateSeconds } from '../task/task-estimate.helpers';
import { isPlayedOn } from '../task/task-day.helpers';
import { isLockedStatus } from '../task/task-lock.helpers';
import type { DayMoment, Step, Task } from '../task/task.domain';
import type { LimitedStep, LimitedTasks, TooLongStep } from './task-view-limit.domain';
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
  const playing = tasks.flatMap(task =>
    listFittingTasks(task, limit).map(fitting => ({ task, fitting }))
  );
  const firstOver = playing.findIndex(({ fitting }) => {
    const isOver = toNextStepSeconds(fitting) > secondsLeft;
    secondsLeft -= toSecondsLeft(fitting);
    return isOver;
  });
  const within = firstOver === -1 ? playing : playing.slice(0, firstOver);
  return { tasks: within.map(({ task }) => task), isReached: firstOver !== -1 };
}

export function listFittingTasks(task: Task, limit: TaskViewLimit | null): Task[] {
  const { steps, groups, status } = task;

  if (isLockedStatus(status)) {
    const estimateSeconds = toTaskEstimateSeconds(steps, groups);
    return isOverLimit({ estimateSeconds }, limit) ? [] : [task];
  }

  const openSteps = listOpenSteps(task);
  const tooLong = openSteps.filter(step => isOverLimit(step, limit));
  const isNothingLeft = tooLong.length > 0 && tooLong.length === openSteps.length;
  return isNothingLeft ? [] : [{ ...task, steps: steps.filter(step => !tooLong.includes(step)) }];
}

export function listTooLongSteps(task: Task, limit: TaskViewLimit | null): TooLongStep[] {
  if (limit === null || isLockedStatus(task.status)) {
    return [];
  }

  const tooLong = listOpenSteps(task).filter(step => isOverLimit(step, limit));
  return tooLong.map(({ id, title, estimateSeconds }) => ({
    taskId: task.id,
    taskTitle: task.title,
    stepId: id,
    stepTitle: title,
    estimateSeconds,
    limitSeconds: toLimitSeconds(limit),
  }));
}

export function toFittingLimit(steps: TooLongStep[]): TaskViewLimit {
  const longest = Math.max(...steps.map(step => step.estimateSeconds));
  return { unit: 'minutes', count: Math.ceil(longest / SECONDS_PER_MINUTE) };
}

export function isOverLimit(step: LimitedStep, limit: TaskViewLimit | null): boolean {
  return limit?.unit === 'minutes' && toCountedSeconds(step) > toLimitSeconds(limit);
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

export function toCountedSeconds({ runsInBackground, estimateSeconds }: LimitedStep): number {
  return runsInBackground === true ? 0 : estimateSeconds;
}

export function toSecondsLeft(task: Task): number {
  const { steps, groups, status } = task;

  if (isLockedStatus(status)) {
    return toTaskEstimateSeconds(steps, groups);
  }

  return listOpenSteps(task).reduce((total, step) => {
    const counts = toRoundCounts(step.groupId, groups);
    return total + toCountedSeconds(step) * toLoopsLeft(step, counts);
  }, 0);
}

function toNextStepSeconds(task: Task): number {
  const { steps, groups, status } = task;

  if (isLockedStatus(status)) {
    return toTaskEstimateSeconds(steps, groups);
  }

  const openSteps = listOpenSteps(task);
  const [next] = listNextStep(openSteps, groups);
  return next === undefined ? 0 : toCountedSeconds(next);
}

function listOpenSteps({ steps, groups }: Task): Step[] {
  return steps.filter(step => {
    const counts = toRoundCounts(step.groupId, groups);
    return step.status !== 'done' && toLoopsLeft(step, counts) > 0;
  });
}
