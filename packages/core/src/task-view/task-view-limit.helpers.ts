import { toLoopTotal, toRoundCount } from '../task/step-loops.helpers';
import { toTaskEstimateSeconds } from '../task/task-estimate.helpers';
import { isLockedStatus } from '../task/task-lock.helpers';
import type { Task } from '../task/task.domain';
import type { TaskViewLimit } from './task-view.domain';

const SECONDS_PER_MINUTE = 60;

const limitUnitTexts: Record<TaskViewLimit['unit'], [one: string, several: string]> = {
  tasks: ['task', 'tasks'],
  steps: ['step', 'steps'],
  minutes: ['min', 'min'],
};

export function toTasksWithinLimit<ViewTask extends Task>(
  tasks: ViewTask[],
  limit: TaskViewLimit | null
): ViewTask[] {
  if (limit === null) {
    return tasks;
  }

  const openTasks = tasks.filter(task => !isLockedStatus(task.status));
  const most = toLimitAmount(limit);
  let amount = 0;
  const firstOver = openTasks.findIndex((task, index) => {
    amount += toTaskAmount(task, limit);
    return index > 0 && amount > most;
  });
  const left = new Set(firstOver === -1 ? [] : openTasks.slice(firstOver));
  return tasks.filter(task => !left.has(task));
}

export function toLimitAmount({ unit, count }: TaskViewLimit): number {
  return unit === 'minutes' ? count * SECONDS_PER_MINUTE : count;
}

export function toLimitText(limit: TaskViewLimit): string {
  return `${limit.count} ${toLimitUnitText(limit)}`;
}

export function toLimitUnitText({ unit, count }: TaskViewLimit): string {
  const [one, several] = limitUnitTexts[unit];
  return count === 1 ? one : several;
}

function toTaskAmount({ steps, groups }: Task, { unit }: TaskViewLimit): number {
  if (unit === 'tasks') {
    return 1;
  }

  if (unit === 'minutes') {
    return toTaskEstimateSeconds(steps, groups);
  }

  return steps.reduce((total, step) => {
    const roundCount = toRoundCount(step.groupId, groups);
    return total + toLoopTotal(step, roundCount);
  }, 0);
}
