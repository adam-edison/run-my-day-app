import { toTaskEstimateSeconds } from '../task/task-estimate.helpers';
import type { Task } from '../task/task.domain';
import {
  listFittingTasks,
  toLimitSeconds,
  toTasksWithinLimit,
} from '../task-view/task-view-limit.helpers';
import type { EstimatedEntry, EstimatedView } from './routine.domain';

export function toRoutineEstimateSeconds(entries: EstimatedEntry[]): number {
  return entries.reduce((total, entry) => total + toEntryEstimateSeconds(entry), 0);
}

export function toRunTasks({ tasks, playedTasks = tasks, limit }: EstimatedView): Task[] {
  return limit === null ? tasks : toTasksWithinLimit(playedTasks, limit);
}

export function toViewEntries(view: EstimatedView): EstimatedEntry[] {
  const { limit } = view;
  return toRunTasks(view).flatMap(shown => listFittingTasks(shown, limit).map(task => ({ task })));
}

function toEntryEstimateSeconds(entry: EstimatedEntry): number {
  if ('task' in entry) {
    return toTaskEstimateSeconds(entry.task.steps, entry.task.groups);
  }

  if ('view' in entry) {
    const { limit } = entry.view;
    const entries = toViewEntries(entry.view);
    const seconds = toRoutineEstimateSeconds(entries);
    const most = limit?.unit === 'minutes' ? toLimitSeconds(limit) : seconds;
    return Math.min(seconds, most);
  }

  return toRoutineEstimateSeconds(entry.routine.entries);
}
