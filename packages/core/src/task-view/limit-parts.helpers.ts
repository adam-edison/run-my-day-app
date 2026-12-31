import { isNotDueYet } from '../task/task-day.helpers';
import type { Task } from '../task/task.domain';
import type { LimitParts, LimitPartsInput, LimitUse } from './task-view-limit.domain';
import {
  listPlayedTasks,
  toLimitSeconds,
  toSecondsLeft,
  toTasksWithinLimit,
} from './task-view-limit.helpers';
import type { TaskViewLimit } from './task-view.domain';

export function toLimitParts<ViewTask extends Task>({
  tasks,
  limit,
  withinCount,
  moment,
}: LimitPartsInput<ViewTask>): LimitParts<ViewTask> {
  if (limit === null) {
    return { within: tasks, after: [], notDue: [] };
  }

  const within = listPlayedTasks(tasks, moment).slice(0, withinCount);
  const ids = within.map(task => task.id);
  const withinIds = new Set(ids);
  const others = tasks.filter(task => !withinIds.has(task.id));
  return {
    within,
    after: others.filter(task => !isNotDueYet(task, moment)),
    notDue: others.filter(task => isNotDueYet(task, moment)),
  };
}

export function toLimitUse(tasks: Task[], limit: TaskViewLimit): LimitUse {
  if (limit.unit === 'tasks') {
    return { limit, used: toTasksWithinLimit(tasks, limit).length };
  }

  const seconds = tasks.reduce((total, task) => total + toSecondsLeft(task), 0);
  const most = toLimitSeconds(limit);
  return { limit, used: Math.min(seconds, most) };
}
