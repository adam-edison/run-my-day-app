import { formatEstimate, toCountText } from '../task/task-estimate.helpers';
import { toRoutineEstimateSeconds } from './routine-estimate.helpers';
import type { EstimatedEntry, RoutineCounts } from './routine.domain';

export function toRoutineSummaryText(entries: EstimatedEntry[]): string {
  const { taskCount, stepCount } = toRoutineCounts(entries);
  const tasks = toCountText(taskCount, 'task');
  const steps = toCountText(stepCount, 'step');
  const estimateSeconds = toRoutineEstimateSeconds(entries);
  const estimate = formatEstimate(estimateSeconds);
  return `${tasks} · ${steps} · ${estimate}`;
}

export function toRoutineStepSummaryText(entries: EstimatedEntry[]): string {
  const { stepCount } = toRoutineCounts(entries);
  const steps = toCountText(stepCount, 'step');
  const estimateSeconds = toRoutineEstimateSeconds(entries);
  return `${steps} · ${formatEstimate(estimateSeconds)}`;
}

function toRoutineCounts(entries: EstimatedEntry[]): RoutineCounts {
  return entries.reduce(
    (counts, entry) => {
      const entryCounts =
        'task' in entry
          ? { taskCount: 1, stepCount: entry.task.steps.length }
          : toRoutineCounts(entry.routine.entries);
      return {
        taskCount: counts.taskCount + entryCounts.taskCount,
        stepCount: counts.stepCount + entryCounts.stepCount,
      };
    },
    { taskCount: 0, stepCount: 0 }
  );
}
