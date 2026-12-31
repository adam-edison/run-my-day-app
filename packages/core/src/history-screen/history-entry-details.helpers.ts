import type { ActivityEvent } from '../activity-log/activity-log.domain';
import {
  type HistoryCommentEvent,
  type HistoryDetailsMoment,
  type HistoryEntryDetails,
  type HistoryField,
  type HistoryFieldMaker,
  historyKindLabels,
  type HistoryGroupEvent,
  type HistoryLabelEvent,
  type HistoryStepEvent,
  type HistoryTaskEvent,
} from './history-screen.domain';
import {
  isLabelEvent,
  toKnownField,
  toMusic,
  toOnOff,
  toTextOr,
  toYesNo,
} from './history-value.helpers';
import { isStepOfRunEvent, toLoopFields, toRunFields } from './history-run-text.helpers';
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
  toTags,
  toTaskStatus,
} from './history-entry-format.helpers';

export function toEntryDetails(
  event: ActivityEvent,
  moment: HistoryDetailsMoment
): HistoryEntryDetails {
  const kind = historyKindLabels[event.itemType];
  const heading = [kind, moment.dayLabel, moment.time].join(', ');
  const fields = toFields(event, moment);
  return { title: moment.title, heading, fields };
}

function toFields(event: ActivityEvent, moment: HistoryDetailsMoment): HistoryField[] {
  if (
    event.itemType === 'block' ||
    event.eventType === 'runStarted' ||
    event.eventType === 'runEnded' ||
    isStepOfRunEvent(event)
  ) {
    return toRunFields(event, moment);
  }

  const toField = toFieldMaker(event);

  if (event.itemType === 'task') {
    return toTaskFields(event, moment, toField);
  }

  if (event.itemType === 'step') {
    return toStepFields(event, toField);
  }

  if (event.itemType === 'comment') {
    return toCommentFields(event, moment, toField);
  }

  if (event.itemType === 'group') {
    return toGroupFields(event, toField);
  }

  if (isLabelEvent(event)) {
    return toLabelFields(event, toField);
  }

  return toField('Archived', event.changes.isArchived, toYesNo);
}

function toLabelFields(event: HistoryLabelEvent, toField: HistoryFieldMaker): HistoryField[] {
  const toName = toTextOr('');
  return toField('Name', event.changes.name, toName);
}

function toCommentFields(
  event: HistoryCommentEvent,
  moment: HistoryDetailsMoment,
  toField: HistoryFieldMaker
): HistoryField[] {
  const toComment = toTextOr('No comment');
  return [
    ...toKnownField('Task', moment.relatedTitles.get(event.taskId) ?? ''),
    ...toField('Comment', event.changes.text, toComment),
  ];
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
  const category = 'category' in changes ? changes.category : undefined;
  const tags = 'tags' in changes ? changes.tags : undefined;
  const notes = 'notes' in changes ? changes.notes : undefined;
  const announcesResuming = 'announcesResuming' in changes ? changes.announcesResuming : undefined;
  const stepOrder = 'stepOrder' in changes ? changes.stepOrder : undefined;
  const stepGroups = 'stepGroups' in changes ? changes.stepGroups : undefined;
  const toStepOrder = toStepOrderFormat(moment.relatedTitles);
  const toStepGroups = toStepGroupsFormat(moment.relatedTitles);
  const toTitle = toTextOr('');
  const titleField = toField('Title', title, toTitle);
  const statusField = toField('Status', status, toTaskStatus);
  const priorityField = toField('Priority', changes.priority, toPriority);
  const toCategory = toTextOr('No category');
  const categoryField = toField('Category', category, toCategory);
  const tagsField = toField('Tags', tags, toTags);
  const toDue = toDueFormat(moment.today);
  const dueField = toField('Due', changes.due, toDue);
  const repeatField = toField('Repeat', changes.repeat, toRepeat);
  const toNotes = toTextOr('No notes');
  const notesField = toField('Notes', notes, toNotes);
  const resumingField = toField('Say when it resumes', announcesResuming, toOnOff);
  const stepsField = toField('Steps', changes.steps, toSteps);
  const orderField = toField('Step order', stepOrder, toStepOrder);
  const groupsField = toField('Step groups', stepGroups, toStepGroups);
  return [
    titleField,
    statusField,
    priorityField,
    categoryField,
    tagsField,
    dueField,
    repeatField,
    notesField,
    resumingField,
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

  const { estimateSeconds, loopCount } = event.changes;
  const { waitForDone, runsInBackground, announcesStart, music } = event.changes;
  const title = event.eventType === 'edited' ? event.changes.title : undefined;
  const toTitle = toTextOr('');
  return [
    toField('Title', title, toTitle),
    toField('Length', estimateSeconds, toLength),
    toField('Loops', loopCount, toLoops),
    toField('Wait for done', waitForDone, toOnOff),
    toField('Runs in the background', runsInBackground, toOnOff),
    toField('Say when it starts', announcesStart, toOnOff),
    toField('Music', music, toMusic),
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
