import type { ActivityEvent } from '../activity-log/activity-log.domain';
import type { RunEvent, StepRunEvent } from '../activity-log/run-event.domain';
import { formatEstimate } from '../task/task-estimate.helpers';
import { stepStatusLabels } from '../task/task.domain';
import type { HistoryField } from './history-screen.domain';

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
  return `Done · ${steps}`;
}

export function toStepRunText({ changes }: StepRunEvent): string {
  const estimate = formatEstimate(changes.estimateSeconds);
  const real = formatEstimate(changes.realSeconds);
  const outcome = stepStatusLabels[changes.outcome];
  return `est ${estimate} · real ${real} · ${outcome}`;
}

export function toRunFields(event: RunEvent): HistoryField[] {
  const routine = toTextField('Routine', event.changes.routineName);

  if (event.eventType === 'runStarted') {
    return [routine];
  }

  if (event.eventType === 'runEnded') {
    return [routine, toTextField('Outcome', 'Complete')];
  }

  const { estimateSeconds, realSeconds, outcome } = event.changes;
  const estimate = formatEstimate(estimateSeconds);
  const real = formatEstimate(realSeconds);
  return [
    routine,
    toTextField('Estimate', estimate),
    toTextField('Real time', real),
    toTextField('Outcome', stepStatusLabels[outcome]),
  ];
}

function toTextField(label: string, text: string): HistoryField {
  return { label, type: 'value', value: { type: 'text', text } };
}
