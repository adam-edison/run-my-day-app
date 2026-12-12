import { toTaskEstimateSeconds } from '../task/task-estimate.helpers';
import type { EstimatedEntry } from './routine.domain';

export function toRoutineEstimateSeconds(entries: EstimatedEntry[]): number {
  return entries.reduce((total, entry) => total + toEntryEstimateSeconds(entry), 0);
}

export function countRoutineTasks(entries: EstimatedEntry[]): number {
  return entries.reduce((total, entry) => total + countEntryTasks(entry), 0);
}

function toEntryEstimateSeconds(entry: EstimatedEntry): number {
  return toLoopEstimateSeconds(entry) * entry.loopCount;
}

function toLoopEstimateSeconds(entry: EstimatedEntry): number {
  if ('task' in entry) {
    return toTaskEstimateSeconds(entry.task.steps);
  }

  return toRoutineEstimateSeconds(entry.routine.entries);
}

function countEntryTasks(entry: EstimatedEntry): number {
  if ('task' in entry) {
    return 1;
  }

  return countRoutineTasks(entry.routine.entries);
}
