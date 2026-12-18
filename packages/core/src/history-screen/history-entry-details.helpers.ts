import type { ActivityEvent } from '../activity-log/activity-log.domain';
import {
  toCount,
  toDueFormat,
  toLength,
  toLoops,
  toPriority,
  toRepeat,
  toRunOutcome,
  toStepOrderFormat,
  toStepStatus,
  toSteps,
  toTaskStatus,
  toTextOr,
  toYesNo,
} from './history-entry-values.helpers';
import {
  type HistoryCommentEvent,
  type HistoryDetailsMoment,
  type HistoryEntryDetails,
  type HistoryField,
  type HistoryFieldMaker,
  historyKindLabels,
  type HistoryStepEvent,
  type HistoryTaskEvent,
} from './history-screen.domain';
import { toRunFields } from './history-run-text.helpers';

export const historyEventTypeTexts = {
  added: 'Added',
  edited: 'Edited',
  deleted: 'Deleted',
  archived: 'Archived',
  restored: 'Restored',
  statusChanged: 'Status changed',
  runStarted: 'Run started',
  runEnded: 'Run ended',
  run: 'Run',
  runPaused: 'Run paused',
  runResumed: 'Run resumed',
} as const;

export function toEntryDetails(
  event: ActivityEvent,
  moment: HistoryDetailsMoment
): HistoryEntryDetails {
  const kind = historyKindLabels[event.itemType];
  const happened =
    historyEventTypeTexts[event.eventType as keyof typeof historyEventTypeTexts] ?? event.eventType;
  const heading = [kind, happened, moment.dayLabel, moment.time].join(' · ');
  const title = event.itemType === 'comment' ? toCommentTaskTitle(event, moment) : moment.title;
  return { title, heading, fields: toFields(event, moment) };
}

function toCommentTaskTitle(event: HistoryCommentEvent, moment: HistoryDetailsMoment): string {
  const taskTitle = moment.relatedTitles.get(event.taskId) ?? '';
  return taskTitle === '' ? moment.title : taskTitle;
}

function toFields(event: ActivityEvent, moment: HistoryDetailsMoment): HistoryField[] {
  if (event.eventType === 'runStarted' || event.eventType === 'run') {
    return toRunFields(event);
  }
  if (event.eventType === 'runEnded' && 'runId' in event.changes) {
    return toRunFields(event);
  }

  const toField = toFieldMaker(event);
  const itemFields = toItemFields(event, moment, toField);
  if (itemFields.length > 0) {
    return itemFields;
  }
  return toRoutineFields(event, toField);
}

function toItemFields(
  event: ActivityEvent,
  moment: HistoryDetailsMoment,
  toField: HistoryFieldMaker
): HistoryField[] | [] {
  if (event.itemType === 'task') {
    return toTaskFields(event, moment, toField);
  }
  if (event.itemType === 'step' && event.eventType !== 'run') {
    return toStepFields(event, toField);
  }
  if (event.itemType === 'comment') {
    const toComment = toTextOr('No comment');
    return toField('Comment', event.changes.text, toComment);
  }
  return [];
}

function toRoutineFields(event: ActivityEvent, toField: HistoryFieldMaker): HistoryField[] {
  if (event.eventType === 'runEnded') {
    const { outcome, completedSteps } = toRunEndChanges(event.changes);
    return [
      toField('Outcome', outcome, toRunOutcome),
      toField('Completed steps', completedSteps, toCount),
    ].flat();
  }
  if (event.eventType === 'archived' || event.eventType === 'restored') {
    return toField('Archived', event.changes.isArchived, toYesNo);
  }
  return [];
}

function toTaskFields(
  event: HistoryTaskEvent,
  moment: HistoryDetailsMoment,
  toField: HistoryFieldMaker
): HistoryField[] {
  if (event.eventType === 'statusChanged') {
    return toField('Status', event.changes.status, toTaskStatus);
  }

  const { changes } = event;
  const title = event.eventType === 'edited' ? changes.title : undefined;
  const status = 'status' in changes ? changes.status : undefined;
  const notes = 'notes' in changes ? changes.notes : undefined;
  const stepOrder = 'stepOrder' in changes ? changes.stepOrder : undefined;
  const toTitle = toTextOr('');
  const toDue = toDueFormat(moment.today);
  const toNotes = toTextOr('No notes');
  const toStepOrder = toStepOrderFormat(moment.relatedTitles);
  return [
    toField('Title', title, toTitle),
    toField('Status', status, toTaskStatus),
    toField('Priority', changes.priority, toPriority),
    toField('Due', changes.due, toDue),
    toField('Repeat', changes.repeat, toRepeat),
    toField('Notes', notes, toNotes),
    toField('Steps', changes.steps, toSteps),
    toField('Step order', stepOrder, toStepOrder),
  ].flat();
}

function toStepFields(event: HistoryStepEvent, toField: HistoryFieldMaker): HistoryField[] {
  if (event.eventType === 'statusChanged') {
    const { status, timeSpentSeconds } = event.changes;
    return [
      toField('Status', status, toStepStatus),
      toField('Time spent', timeSpentSeconds, toLength),
    ].flat();
  }

  const { estimateSeconds, loopCount, waitForDone } = event.changes;
  const title = event.eventType === 'edited' ? event.changes.title : undefined;
  const toTitle = toTextOr('');
  return [
    toField('Title', title, toTitle),
    toField('Length', estimateSeconds, toLength),
    toField('Loops', loopCount, toLoops),
    toField('Wait for done', waitForDone, value => ({
      type: 'text',
      text: value ? 'On' : 'Off',
    })),
  ].flat();
}

function toRunEndChanges(changes: Extract<ActivityEvent, { eventType: 'runEnded' }>['changes']) {
  if ('completedSteps' in changes) {
    return {
      outcome: toChangeValue(changes.outcome),
      completedSteps: toChangeValue(changes.completedSteps),
    };
  }
  return { outcome: noChange, completedSteps: noChange };
}

const noChange = { old: null, new: null };

function toChangeValue<Value>(value: Value | { old: Value | null; new: Value | null } | undefined) {
  if (value === undefined) {
    return noChange;
  }
  if (typeof value === 'object' && value !== null && 'old' in value && 'new' in value) {
    return value as { old: Value | null; new: Value | null };
  }
  return { old: null, new: value as Value };
}

function toFieldMaker(event: ActivityEvent): HistoryFieldMaker {
  return function toField(label, change, format) {
    if (change === undefined) {
      return [];
    }

    if (event.eventType === 'added') {
      const value = format(change.new);
      return [{ label, type: 'value', value }];
    }

    if (event.eventType === 'deleted') {
      const value = format(change.old);
      return [{ label, type: 'value', value }];
    }

    const before = format(change.old);
    const after = format(change.new);
    return [{ label, type: 'change', before, after }];
  };
}
