import type { ActivityEvent } from '../activity-log/activity-log.domain';
import type { RunEvent, StepRunEvent } from '../activity-log/run-event.domain';
import type { RunEndRecord } from '../routine-run/run-record.domain';
import { formatEstimate } from '../task/task-estimate.helpers';
import { stepStatusLabels } from '../task/task.domain';
import type {
  HistoryDetailsMoment,
  HistoryField,
  HistoryLoopEvent,
  HistoryStepOfRunEvent,
} from './history-screen.domain';
import { toKnownField, toTextField } from './history-value.helpers';

const stepRunOutcomeLabels = { done: 'Done', skipped: 'Skipped', interrupted: 'Interrupted' };

const runOutcomeLabels = { complete: 'Complete', incomplete: 'Incomplete' };

export function toRunStarts(events: ActivityEvent[]): Map<string, string> {
  const starts = new Map<string, string>();

  for (const event of events) {
    if (event.eventType === 'runStarted' || event.eventType === 'runRestarted') {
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

export function isStepOfRunEvent(event: ActivityEvent): event is HistoryStepOfRunEvent {
  return ['run', 'paused', 'resumed', 'extended'].includes(event.eventType);
}

export function toRunNames({ changes }: HistoryStepOfRunEvent): string[] {
  const { routineName = '', blockName = '' } = changes;
  return [routineName, blockName].filter(name => name !== '');
}

export function toStepRunText({ changes }: StepRunEvent): string {
  return changes.outcome === 'done'
    ? formatEstimate(changes.realSeconds)
    : stepRunOutcomeLabels[changes.outcome];
}

export function toStepRunSearchText({ changes }: StepRunEvent): string {
  const estimate = formatEstimate(changes.estimateSeconds);
  const real = formatEstimate(changes.realSeconds);
  const outcome = stepRunOutcomeLabels[changes.outcome];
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
  if (event.itemType === 'block') {
    const block = toTextField('Block', event.changes.blockName);
    return [block, ...toKnownField('Started', moment.runFacts.startedText ?? '')];
  }

  if (event.itemType === 'routine') {
    return toRoutineRunFields(event, moment);
  }

  return toStepOfRunFields(event, moment);
}

function toRoutineRunFields(
  event: Extract<RunEvent, { itemType: 'routine' }>,
  { runFacts }: HistoryDetailsMoment
): HistoryField[] {
  const routine = toTextField('Routine', event.changes.routineName);

  if (event.eventType === 'runStarted') {
    return [routine];
  }

  const { startedText, doneStepCount } = runFacts;
  const doneSteps = toStepCountText(doneStepCount);
  return [
    routine,
    ...toKnownField('Started', startedText ?? ''),
    toTextField('Done', doneSteps),
    toTextField('Result', runOutcomeLabels[event.changes.outcome]),
  ];
}

function toStepOfRunFields(
  event: Extract<RunEvent, { itemType: 'step' }>,
  moment: HistoryDetailsMoment
): HistoryField[] {
  const { routineName = '', blockName = '' } = event.changes;
  const owners = [...toKnownField('Routine', routineName), ...toKnownField('Block', blockName)];
  const task = toKnownField('Task', moment.relatedTitles.get(event.changes.taskId) ?? '');

  if (event.eventType === 'resumed') {
    return [...task, ...owners];
  }

  if (event.eventType === 'paused') {
    const { lengthSeconds } = event.changes;
    const lengthText = lengthSeconds === null ? '' : formatEstimate(lengthSeconds);
    return [...task, ...owners, ...toKnownField('Length', lengthText)];
  }

  if (event.eventType === 'extended') {
    const addedText = formatEstimate(event.changes.addedSeconds);
    return [...task, ...owners, toTextField('Time added', addedText)];
  }

  const { estimateSeconds, realSeconds, outcome } = event.changes;
  const length = formatEstimate(estimateSeconds);
  const timeSpent = formatEstimate(realSeconds);
  return [
    ...task,
    ...owners,
    toTextField('Length', length),
    toTextField('Time spent', timeSpent),
    toTextField('Result', stepRunOutcomeLabels[outcome]),
  ];
}

function toStepCountText(count: number): string {
  return count === 1 ? '1 step' : `${count} steps`;
}
