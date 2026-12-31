import { toOpenRunSteps } from '../routine-run/run-plan-steps.helpers';
import { toTaskEstimateSeconds } from '../task/task-estimate.helpers';
import { isForLaterDay } from '../task/task-day.helpers';
import { isLockedStatus } from '../task/task-lock.helpers';
import type { Task } from '../task/task.domain';
import type { LimitParts, LimitPartsInput, LimitUse } from './task-view-limit.domain';
import {
  listFittingTasks,
  listPlayedTasks,
  toCountedSeconds,
  toLimitSeconds,
  toSecondsLeft,
  toTasksWithinLimit,
} from './task-view-limit.helpers';
import type { TaskViewLimit } from './task-view.domain';

export function toLimitParts<ViewTask extends Task>({
  tasks,
  limit,
  withinCount,
  today,
}: LimitPartsInput<ViewTask>): LimitParts<ViewTask> {
  if (limit === null) {
    return { within: tasks, after: [], otherDays: [] };
  }

  const played = listPlayedTasks(tasks, today);
  const fitting = played.filter(task => listFittingTasks(task, limit).length > 0);
  const within = fitting.slice(0, withinCount);
  const ids = within.map(task => task.id);
  const withinIds = new Set(ids);
  const others = tasks.filter(task => !withinIds.has(task.id) && !isTooLongTask(task, limit));
  return {
    within,
    after: others.filter(task => !isForLaterDay(task, today)),
    otherDays: others.filter(task => isForLaterDay(task, today)),
  };
}

export function toLimitUse(tasks: Task[], limit: TaskViewLimit): LimitUse {
  const within = toTasksWithinLimit(tasks, limit);

  if (limit.unit === 'tasks') {
    return { limit, used: within.length, nextSeconds: null };
  }

  const fitting = tasks.flatMap(task => listFittingTasks(task, limit));
  const counted = fitting.slice(0, within.length + 1);
  const limitSeconds = toLimitSeconds(limit);
  let used = 0;

  for (const seconds of counted.flatMap(listPlayedSeconds)) {
    if (used + seconds > limitSeconds) {
      return { limit, used, nextSeconds: seconds };
    }

    used += seconds;
  }

  return { limit, used, nextSeconds: null };
}

export function isTooLongTask(task: Task, limit: TaskViewLimit | null): boolean {
  return !isLockedStatus(task.status) && listFittingTasks(task, limit).length === 0;
}

export function toLimitedTaskSeconds(task: Task, limit: TaskViewLimit): number {
  const [fitting = task] = listFittingTasks(task, limit);
  return toSecondsLeft(fitting);
}

function listPlayedSeconds(task: Task): number[] {
  return isLockedStatus(task.status)
    ? [toTaskEstimateSeconds(task.steps, task.groups)]
    : toOpenRunSteps({ task, entryKey: task.id, routines: [] }).map(toCountedSeconds);
}
