import { toTaskEstimateSeconds } from '../task/task-estimate.helpers';
import type { EstimatedEntry } from './routine.domain';

export function toRoutineEstimateSeconds(entries: EstimatedEntry[]): number {
  return entries.reduce((total, entry) => total + toTaskEstimateSeconds(entry.task.steps), 0);
}
