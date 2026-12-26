import type { ActivityEvent } from '../activity-log/activity-log.domain';
import type { RunEvent, StepRunEvent } from '../activity-log/run-event.domain';
import type { RunEndRecord } from '../routine-run/run-record.domain';
import { formatEstimate } from '../task/task-estimate.helpers';
import { stepStatusLabels } from '../task/task.domain';
import type { HistoryDetailsMoment, HistoryField, HistoryLoopEvent } from './history-screen.domain';

const runOutcomeLabels = { complete: 'Complete', incomplete: 'Incomplete' };

export function toRunStarts(events: ActivityEvent[]): Map<string, string> {
  const starts = new Map<string, string>();

  for (const event of events) {
    if (event.eventType === 'runStarted') {
      starts.set(event.changes.runId, event.occurredAt);
    }
  }

  return starts;
}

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

export function toRunEndedSearchText(stepCount: number, outcome: RunEndRecord['outcome']): string {
  const label = outcome === 'complete' ? 'Done' : 'Incomplete';
  return `${label} · ${toStepCountText(stepCount)}`;
}

export function toStepRunText({ changes }: StepRunEvent): string {
  return changes.outcome === 'done'
    ? formatEstimate(changes.realSeconds)
    : stepStatusLabels[changes.outcome];
}

export function toStepRunSearchText({ changes }: StepRunEvent): string {
  const estimate = formatEstimate(changes.estimateSeconds);
  const real = formatEstimate(changes.realSeconds);
  const outcome = stepStatusLabels[changes.outcome];
  return `est ${estimate} · real ${real} · ${outcome}`;
}

export function toLoopEndedText({ changes }: HistoryLoopEvent): string {
  return `Loop ${changes.finishedLoops.new} of ${changes.loopTotal} finished`;
}

export function toLoopEndedSearchText({ changes }: HistoryLoopEvent): string {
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

export function toRunFields(event: RunEvent, moment: HistoryDetailsMoment): HistoryField[] {
  const routine = toTextField('Routine', event.changes.routineName);

  if (event.eventType === 'runStarted') {
    return [routine];
  }

  if (event.eventType === 'runEnded') {
    const { startedText, doneStepCount } = moment.runFacts;
    const doneSteps = toStepCountText(doneStepCount);
    return [
      routine,
      ...toKnownField('Started', startedText ?? ''),
      toTextField('Done', doneSteps),
      toTextField('Result', runOutcomeLabels[event.changes.outcome]),
    ];
  }

  const { taskId, estimateSeconds, realSeconds, outcome } = event.changes;
  const length = formatEstimate(estimateSeconds);
  const timeSpent = formatEstimate(realSeconds);
  return [
    ...toKnownField('Task', moment.relatedTitles.get(taskId) ?? ''),
    routine,
    toTextField('Length', length),
    toTextField('Time spent', timeSpent),
    toTextField('Result', stepStatusLabels[outcome]),
  ];
}

export function toKnownField(label: string, text: string): HistoryField[] {
  return text === '' ? [] : [toTextField(label, text)];
}

function toStepCountText(count: number): string {
  return count === 1 ? '1 step' : `${count} steps`;
}

function toTextField(label: string, text: string): HistoryField {
  return { label, type: 'value', value: { type: 'text', text } };
}
