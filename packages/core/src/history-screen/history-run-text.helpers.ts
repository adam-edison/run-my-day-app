import { formatEstimate } from '../task/task-estimate.helpers';
import { stepStatusLabels } from '../task/task.domain';
import { skipReasonTexts } from '../skipped-task/skipped-task.helpers';
import { toDueFormat, toTaskStatus } from './history-entry-format.helpers';
import type {
  HistoryDetailsMoment,
  HistoryField,
  HistoryLoopEvent,
  HistoryStepRunEvent,
} from './history-screen.domain';
import { toKnownField, toTextField } from './history-value.helpers';

const stepRunOutcomeLabels = { done: 'Done', skipped: 'Skipped', interrupted: 'Stopped' };

export function toStepRunText({ changes: { outcome, realSeconds } }: HistoryStepRunEvent): string {
  if (outcome === 'skipped') {
    return stepRunOutcomeLabels.skipped;
  }

  const time = formatEstimate(realSeconds);
  return outcome === 'interrupted' ? `Stopped at ${time}` : time;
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

export function toStepRunFields(
  { changes }: HistoryStepRunEvent,
  { relatedTitles, completion, today }: HistoryDetailsMoment
): HistoryField[] {
  const { taskId, routineName, blockName } = changes;
  const { estimateSeconds, realSeconds, pausedSeconds, addedSeconds } = changes;
  const { loopNumber, loopCount } = changes.place;
  const reason = changes.stopReason && skipReasonTexts[changes.stopReason];
  const length = formatEstimate(estimateSeconds);
  return [
    ...toKnownField('Task', relatedTitles.get(taskId) ?? ''),
    ...toKnownField('Routine', routineName ?? ''),
    ...toKnownField('Block', blockName ?? ''),
    ...toKnownField('Loop', loopCount === 1 ? '' : `${loopNumber} of ${loopCount}`),
    toTextField('Length', length),
    ...toTimeField('Time spent', realSeconds),
    ...toTimeField('Paused', pausedSeconds),
    ...toTimeField('Time added', addedSeconds),
    toTextField('Result', stepRunOutcomeLabels[changes.outcome]),
    ...toKnownField('Reason', reason ?? ''),
    ...toCompletionFields(completion, today),
  ];
}

function toTimeField(label: string, seconds: number): HistoryField[] {
  const time = formatEstimate(seconds);
  return seconds === 0 ? [] : [toTextField(label, time)];
}

function toCompletionFields(
  completion: HistoryDetailsMoment['completion'],
  today: string
): HistoryField[] {
  if (completion === null) {
    return [];
  }

  const { status, due } = completion;
  const toDue = toDueFormat(today);
  const statusField: HistoryField =
    status === 'extraCompletion'
      ? toTextField('Status', 'Extra completion')
      : { label: 'Status', type: 'value', value: toTaskStatus(status) };
  return [
    statusField,
    ...(due === undefined ? [] : [{ label: 'Due', type: 'value' as const, value: toDue(due) }]),
  ];
}
