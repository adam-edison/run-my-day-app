import { toTaskEstimateSeconds } from '../task/task-estimate.helpers';
import { toTasksWithinLimit } from '../task-view/task-view-limit.helpers';
import type { EstimatedEntry, EstimatedView } from './routine.domain';

export function toRoutineEstimateSeconds(entries: EstimatedEntry[]): number {
  return entries.reduce((total, entry) => total + toEntryEstimateSeconds(entry), 0);
}

export function toViewEntries({ tasks, limit }: EstimatedView): EstimatedEntry[] {
  const shownTasks = toTasksWithinLimit(tasks, limit);
  return shownTasks.map(task => ({ task }));
}

function toEntryEstimateSeconds(entry: EstimatedEntry): number {
  if ('task' in entry) {
    return toTaskEstimateSeconds(entry.task.steps, entry.task.groups);
  }

  if ('view' in entry) {
    const entries = toViewEntries(entry.view);
    return toRoutineEstimateSeconds(entries);
  }

  return toRoutineEstimateSeconds(entry.routine.entries);
}
