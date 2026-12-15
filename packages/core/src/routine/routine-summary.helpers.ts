import { formatEstimate } from '../task/task-estimate.helpers';
import { toRoutineEstimateSeconds } from './routine-estimate.helpers';
import type { EstimatedEntry } from './routine.domain';

export function toRoutineSummaryText(entries: EstimatedEntry[]): string {
  const stepTotal = entries.reduce((total, entry) => total + entry.task.steps.length, 0);
  const taskCount = toCountText(entries.length, 'task');
  const stepCount = toCountText(stepTotal, 'step');
  const estimateSeconds = toRoutineEstimateSeconds(entries);
  const estimate = formatEstimate(estimateSeconds);
  return `${taskCount} · ${stepCount} · ${estimate}`;
}

function toCountText(count: number, noun: string): string {
  return count === 1 ? `1 ${noun}` : `${count} ${noun}s`;
}
