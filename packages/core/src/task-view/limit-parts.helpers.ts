import { isNotDueYet } from '../task/task-day.helpers';
import type { Task } from '../task/task.domain';
import type { LimitParts, LimitPartsInput, LimitUse } from './task-view-limit.domain';
import { isLongerThanLimit, listPlayedTasks, toSecondsLeft } from './task-view-limit.helpers';
import type { TaskViewLimit } from './task-view.domain';

export function toLimitParts<ViewTask extends Task>({
  tasks,
  limit,
  withinCount,
  moment,
}: LimitPartsInput<ViewTask>): LimitParts<ViewTask> {
  if (limit === null) {
    return { tooLong: [], within: tasks, after: [], notDue: [] };
  }

  const tooLong = tasks.filter(task => isLongerThanLimit(task, limit));
  const shorter = tasks.filter(task => !isLongerThanLimit(task, limit));
  const within = listPlayedTasks(shorter, moment).slice(0, withinCount);
  const ids = within.map(task => task.id);
  const withinIds = new Set(ids);
  const others = shorter.filter(task => !withinIds.has(task.id));
  return {
    tooLong,
    within,
    after: others.filter(task => !isNotDueYet(task, moment)),
    notDue: others.filter(task => isNotDueYet(task, moment)),
  };
}

export function toLimitUse(within: Task[], limit: TaskViewLimit): LimitUse {
  const used =
    limit.unit === 'tasks'
      ? within.length
      : within.reduce((total, task) => total + toSecondsLeft(task), 0);
  return { limit, used };
}
