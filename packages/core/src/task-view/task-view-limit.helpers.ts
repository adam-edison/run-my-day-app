import { toGroupRound, toLoopsLeft, toNextLoop, toRoundCount } from '../task/step-loops.helpers';
import { toTaskEstimateSeconds } from '../task/task-estimate.helpers';
import { isLockedStatus } from '../task/task-lock.helpers';
import type { Step, Task } from '../task/task.domain';
import type { TooLongStep } from './task-view-limit.domain';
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
  if (limit === null) {
    return tasks;
  }

  if (limit.unit === 'tasks') {
    return tasks.slice(0, limit.count);
  }

  let secondsLeft = toLimitSeconds(limit);
  const firstOver = tasks.findIndex(task => {
    const isOver = toNextStep(task).estimateSeconds > secondsLeft;
    secondsLeft -= toSecondsLeft(task);
    return isOver;
  });
  return firstOver === -1 ? tasks : tasks.slice(0, firstOver);
}

export function listTooLongSteps(task: Task, limit: TaskViewLimit | null): TooLongStep[] {
  if (toTasksWithinLimit([task], limit).length > 0 || limit === null) {
    return [];
  }

  const { title, estimateSeconds } = toNextStep(task);
  const limitSeconds = toLimitSeconds(limit);
  return [{ taskTitle: task.title, stepTitle: title, estimateSeconds, limitSeconds }];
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

function toNextStep(task: Task): Pick<Step, 'title' | 'estimateSeconds'> {
  const { title, steps, groups, status } = task;

  if (isLockedStatus(status)) {
    return { title, estimateSeconds: toTaskEstimateSeconds(steps, groups) };
  }

  const openSteps = listOpenSteps(task);
  const [first] = openSteps;

  if (first === undefined) {
    return { title, estimateSeconds: 0 };
  }

  const siblings = openSteps.filter(step => step === first || isSameGroup(step, first));
  const roundCount = toRoundCount(first.groupId, groups);
  const round = toGroupRound(siblings, roundCount);
  const next = siblings.find(step => toNextLoop(step).round === round) ?? first;
  return { title: next.title, estimateSeconds: toCountedSeconds(next) };
}

function toSecondsLeft(task: Task): number {
  const { steps, groups, status } = task;

  if (isLockedStatus(status)) {
    return toTaskEstimateSeconds(steps, groups);
  }

  return listOpenSteps(task).reduce((total, step) => {
    const roundCount = toRoundCount(step.groupId, groups);
    return total + toCountedSeconds(step) * toLoopsLeft(step, roundCount);
  }, 0);
}

function listOpenSteps({ steps, groups }: Task): Step[] {
  return steps.filter(step => {
    const roundCount = toRoundCount(step.groupId, groups);
    return step.status !== 'done' && toLoopsLeft(step, roundCount) > 0;
  });
}

function isSameGroup({ groupId }: Step, other: Step): boolean {
  return groupId !== null && groupId === other.groupId;
}

function toCountedSeconds({ runsInBackground, estimateSeconds }: Step): number {
  return runsInBackground === true ? 0 : estimateSeconds;
}
