import { toTaskEstimateSeconds } from '../task/task-estimate.helpers';
import { type EstimatedEntry, maxRoutineEstimateSeconds } from './routine.domain';

export function toRoutineEstimateSeconds(entries: EstimatedEntry[]): number {
  return entries.reduce((total, entry) => total + toEntryEstimateSeconds(entry), 0);
}

export function isRoutineTooLong(entries: EstimatedEntry[]): boolean {
  return toRoutineEstimateSeconds(entries) > maxRoutineEstimateSeconds;
}

function toEntryEstimateSeconds(entry: EstimatedEntry): number {
  return 'task' in entry
    ? toTaskEstimateSeconds(entry.task.steps)
    : toRoutineEstimateSeconds(entry.routine.entries);
}
