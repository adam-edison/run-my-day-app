import { formatEstimate, toCountText } from '../task/task-estimate.helpers';
import { toRoutineEstimateSeconds, toViewEntries } from './routine-estimate.helpers';
import type { EstimatedEntry, RoutineCounts } from './routine.domain';

export function toRoutineSummaryText(entries: EstimatedEntry[]): string {
  const { taskCount, stepCount } = toRoutineCounts(entries);
  const tasks = toCountText(taskCount, 'task');
  const steps = toCountText(stepCount, 'step');
  const estimateSeconds = toRoutineEstimateSeconds(entries);
  const estimate = formatEstimate(estimateSeconds);
  return `${tasks}, ${steps}, ${estimate}`;
}

function toRoutineCounts(entries: EstimatedEntry[]): RoutineCounts {
  return entries.reduce(
    (counts, entry) => {
      const entryCounts = toEntryCounts(entry);
      return {
        taskCount: counts.taskCount + entryCounts.taskCount,
        stepCount: counts.stepCount + entryCounts.stepCount,
      };
    },
    { taskCount: 0, stepCount: 0 }
  );
}

function toEntryCounts(entry: EstimatedEntry): RoutineCounts {
  if ('task' in entry) {
    return { taskCount: 1, stepCount: entry.task.steps.length };
  }

  if ('view' in entry) {
    const entries = toViewEntries(entry.view);
    return toRoutineCounts(entries);
  }

  return toRoutineCounts(entry.routine.entries);
}
