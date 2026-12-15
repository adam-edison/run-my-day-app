import { formatEstimate, toTaskEstimateSeconds } from '../task/task-estimate.helpers';
import type { Step } from '../task/task.domain';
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

export function toTaskSummaryText(steps: Pick<Step, 'estimateSeconds'>[]): string {
  const stepCount = toCountText(steps.length, 'step');
  const estimateSeconds = toTaskEstimateSeconds(steps);
  const estimate = formatEstimate(estimateSeconds);
  return `${stepCount} · ${estimate}`;
}

function toCountText(count: number, noun: string): string {
  return count === 1 ? `1 ${noun}` : `${count} ${noun}s`;
}
