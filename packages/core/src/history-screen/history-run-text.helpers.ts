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

export function toRunEndedText(stepCount: number, outcome: 'complete' | 'incomplete'): string {
  const steps = stepCount === 1 ? '1 step' : `${stepCount} steps`;
  return `${outcome === 'complete' ? 'Done' : 'Incomplete'} · ${steps}`;
}

export function toStepRunText({ changes }: StepRunEvent): string {
  const estimate = formatEstimate(changes.estimateSeconds);
  const real = formatEstimate(changes.realSeconds);
  const outcome = stepStatusLabels[changes.outcome];
  return `est ${estimate} · real ${real} · ${outcome}`;
}

export function toRunFields(event: RunEvent): HistoryField[] {
  if (event.eventType === 'runEnded' && !('routineName' in event.changes)) {
    return [];
  }
  const routineName = 'routineName' in event.changes ? event.changes.routineName : '';
  const routine = toTextField('Routine', routineName);

  if (event.eventType === 'runStarted') {
    return [routine];
  }

  if (event.eventType === 'runEnded') {
    const outcome = 'outcome' in event.changes ? event.changes.outcome : 'complete';
    const label = outcome === 'incomplete' ? 'Incomplete' : 'Complete';
    return [routine, toTextField('Outcome', label)];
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
