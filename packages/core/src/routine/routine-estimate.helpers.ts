import { toTaskEstimateSeconds } from '../task/task-estimate.helpers';
import { type EstimatedEntry, maxRoutineEstimateSeconds } from './routine.domain';

export function toRoutineEstimateSeconds(entries: EstimatedEntry[]): number {
  return entries.reduce((total, entry) => total + toEntryEstimateSeconds(entry), 0);
}

export function isRoutineTooLong(entries: EstimatedEntry[]): boolean {
  return toRoutineEstimateSeconds(entries) > maxRoutineEstimateSeconds;
}

function toEntryEstimateSeconds(entry: EstimatedEntry): number {
  if ('task' in entry) {
    return toTaskEstimateSeconds(entry.task.steps, entry.task.groups);
  }
  return toRoutineEstimateSeconds(entry.routine.entries);
}
