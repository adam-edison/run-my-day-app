import type { ActivityEvent } from '../activity-log/activity-log.domain';
import type { RunEvent, StepRunEvent } from '../activity-log/run-event.domain';
import type { RunEndRecord } from '../routine-run/run-record.domain';
import { formatEstimate } from '../task/task-estimate.helpers';
import { stepStatusLabels } from '../task/task.domain';
import type { HistoryField, HistoryLoopEvent } from './history-screen.domain';

const runOutcomeLabels = { complete: 'Complete', incomplete: 'Incomplete' };

export function toDoneStepCounts(events: ActivityEvent[]): Map<string, number> {
  const counts = new Map<string, number>();

  for (const event of events) {
    if (event.eventType === 'run' && event.changes.outcome === 'done') {
      const { runId } = event.changes;
      counts.set(runId, (counts.get(runId) ?? 0) + 1);
    }
  }

  return counts;
}

export function toRunEndedText(stepCount: number, outcome: RunEndRecord['outcome']): string {
  const steps = stepCount === 1 ? '1 step' : `${stepCount} steps`;
  return outcome === 'complete' ? `Done · ${steps}` : `Incomplete · ${steps}`;
}

export function toStepRunText({ changes }: StepRunEvent): string {
  const estimate = formatEstimate(changes.estimateSeconds);
  const real = formatEstimate(changes.realSeconds);
  const outcome = stepStatusLabels[changes.outcome];
  return `est ${estimate} · real ${real} · ${outcome}`;
}

export function toLoopEndedText({ changes }: HistoryLoopEvent): string {
  const loop = `Loop ${changes.finishedLoops.new} of ${changes.loopTotal}`;
  return changes.timeSpentSeconds === null
    ? loop
    : `${loop} · ${formatEstimate(changes.timeSpentSeconds)}`;
}

export function toLoopFields({ changes }: HistoryLoopEvent): HistoryField[] {
  const { finishedLoops, loopTotal, timeSpentSeconds, status } = changes;
  const timeSpent = timeSpentSeconds === null ? 'None' : formatEstimate(timeSpentSeconds);
  return [
    toTextField('Loop', `${finishedLoops.new} of ${loopTotal}`),
    toTextField('Time spent', timeSpent),
    ...(status === undefined ? [] : [toTextField('Status', stepStatusLabels[status.new])]),
  ];
}

export function toRunFields(event: RunEvent): HistoryField[] {
  const routine = toTextField('Routine', event.changes.routineName);

  if (event.eventType === 'runStarted') {
    return [routine];
  }

  if (event.eventType === 'runEnded') {
    return [routine, toTextField('Outcome', runOutcomeLabels[event.changes.outcome])];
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
