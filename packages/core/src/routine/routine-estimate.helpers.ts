import { toTaskEstimateSeconds } from '../task/task-estimate.helpers';
import { type EstimatedEntry, maxRoutineEstimateSeconds } from './routine.domain';

export function toRoutineEstimateSeconds(entries: EstimatedEntry[]): number {
  return entries.reduce((total, entry) => total + toTaskEstimateSeconds(entry.task.steps), 0);
}

export function isRoutineTooLong(entries: EstimatedEntry[]): boolean {
  return toRoutineEstimateSeconds(entries) > maxRoutineEstimateSeconds;
}
