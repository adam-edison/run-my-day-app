import type { ActivityEvent } from '../activity-log/activity-log.domain';
import {
  type HistoryCommentEvent,
  type HistoryDetailsMoment,
  type HistoryEntryDetails,
  type HistoryField,
  type HistoryFieldMaker,
  historyKindLabels,
  type HistoryGroupEvent,
  type HistoryStepEvent,
  type HistoryTaskEvent,
} from './history-screen.domain';
import { toText, toTextOr, toYesNo } from './history-value.helpers';
import { toLoopFields, toRunFields } from './history-run-text.helpers';
import {
  toDueFormat,
  toLength,
  toLoops,
  toPriority,
  toRepeat,
  toStepGroupsFormat,
  toStepOrderFormat,
  toStepStatus,
  toSteps,
  toTaskStatus,
} from './history-entry-format.helpers';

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
  loopEnded: 'Loop finished',
} as const;

export function toEntryDetails(
  event: ActivityEvent,
  moment: HistoryDetailsMoment
): HistoryEntryDetails {
  const kind = historyKindLabels[event.itemType];
  const happened = historyEventTypeTexts[event.eventType];
  const heading = [kind, happened, moment.dayLabel, moment.time].join(' · ');
  const title = event.itemType === 'comment' ? toCommentTaskTitle(event, moment) : moment.title;
  const fields = toFields(event, moment);
  return { title, heading, fields };
}

function toCommentTaskTitle(event: HistoryCommentEvent, moment: HistoryDetailsMoment): string {
  const taskTitle = moment.relatedTitles.get(event.taskId) ?? '';
  return taskTitle === '' ? moment.title : taskTitle;
}

function toFields(event: ActivityEvent, moment: HistoryDetailsMoment): HistoryField[] {
  if (
    event.eventType === 'runStarted' ||
    event.eventType === 'runEnded' ||
    event.eventType === 'run'
  ) {
    return toRunFields(event);
  }

  const toField = toFieldMaker(event);

  if (event.itemType === 'task') {
    return toTaskFields(event, moment, toField);
  }

  if (event.itemType === 'step') {
    return toStepFields(event, toField);
  }

  if (event.itemType === 'comment') {
    const toComment = toTextOr('No comment');
    return toField('Comment', event.changes.text, toComment);
  }

  if (event.itemType === 'group') {
    return toGroupFields(event, toField);
  }

  return toField('Archived', event.changes.isArchived, toYesNo);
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
  const stepGroups = 'stepGroups' in changes ? changes.stepGroups : undefined;
  const toStepOrder = toStepOrderFormat(moment.relatedTitles);
  const toStepGroups = toStepGroupsFormat(moment.relatedTitles);
  const toTitle = toTextOr('');
  const titleField = toField('Title', title, toTitle);
  const statusField = toField('Status', status, toTaskStatus);
  const priorityField = toField('Priority', changes.priority, toPriority);
  const toDue = toDueFormat(moment.today);
  const dueField = toField('Due', changes.due, toDue);
  const repeatField = toField('Repeat', changes.repeat, toRepeat);
  const toNotes = toTextOr('No notes');
  const notesField = toField('Notes', notes, toNotes);
  const stepsField = toField('Steps', changes.steps, toSteps);
  const orderField = toField('Step order', stepOrder, toStepOrder);
  const groupsField = toField('Step groups', stepGroups, toStepGroups);
  return [
    titleField,
    statusField,
    priorityField,
    dueField,
    repeatField,
    notesField,
    stepsField,
    orderField,
    groupsField,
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

  if (event.eventType === 'loopEnded') {
    return toLoopFields(event);
  }

  const { estimateSeconds, loopCount, waitForDone } = event.changes;
  const title = event.eventType === 'edited' ? event.changes.title : undefined;
  const toTitle = toTextOr('');
  return [
    toField('Title', title, toTitle),
    toField('Length', estimateSeconds, toLength),
    toField('Loops', loopCount, toLoops),
    toField('Wait for done', waitForDone, on => toText(on ? 'On' : 'Off')),
  ].flat();
}

function toGroupFields(event: HistoryGroupEvent, toField: HistoryFieldMaker): HistoryField[] {
  const name = event.eventType === 'edited' ? event.changes.name : undefined;
  const { loopCount } = event.changes;
  const toName = toTextOr('');
  return [toField('Name', name, toName), toField('Loops', loopCount, toLoops)].flat();
}

function toFieldMaker(event: ActivityEvent): HistoryFieldMaker {
  return function toField(label, change, format) {
    if (change === undefined) {
      return [];
    }
    if (event.eventType === 'added') {
      return [{ label, type: 'value', value: format(change.new) }];
    }
    if (event.eventType === 'deleted') {
      return [{ label, type: 'value', value: format(change.old) }];
    }
    return [{ label, type: 'change', before: format(change.old), after: format(change.new) }];
  };
}
