import type { ActivityEvent } from '../activity-log/activity-log.domain';
import type { StepRunEvent } from '../activity-log/run-event.domain';
import { formatEstimate } from '../task/task-estimate.helpers';
import { stepStatusLabels } from '../task/task.domain';

export function toStepRunCounts(events: ActivityEvent[]): Map<string, number> {
  const counts = new Map<string, number>();

  for (const event of events) {
    if (event.eventType === 'run') {
      const { runId } = event.changes;
      counts.set(runId, (counts.get(runId) ?? 0) + 1);
    }
  }

  return counts;
}

export function toRunEndedText(stepCount: number): string {
  const steps = stepCount === 1 ? '1 step' : `${stepCount} steps`;
  return `Run complete · ${steps}`;
}

export function toStepRunText({ changes }: StepRunEvent): string {
  const estimate = formatEstimate(changes.estimateSeconds);
  const real = formatEstimate(changes.realSeconds);
  const outcome = stepStatusLabels[changes.outcome];
  return `${changes.routineName} · est ${estimate} · real ${real} · ${outcome}`;
}
