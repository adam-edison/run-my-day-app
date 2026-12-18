import type { ActivityEvent } from '../activity-log/activity-log.domain';
import { toDayText } from '../task/due-text.helpers';
import { toRepeatText } from '../task/repeat-text.helpers';
import type { Repeat } from '../task/repeat.domain';
import { formatEstimate } from '../task/task-estimate.helpers';
import {
  type Due,
  type StepStatus,
  stepStatusLabels,
  type TaskStatus,
  taskStatusLabels,
} from '../task/task.domain';
import { type TaskPriority, taskPriorityLabels } from '../task/task-priority.domain';
import {
  type HistoryCommentEvent,
  type HistoryDetailsMoment,
  type HistoryEntryDetails,
  type HistoryField,
  type HistoryFieldMaker,
  historyKindLabels,
  type HistoryStepEvent,
  type HistoryStepValue,
  type HistoryTaskEvent,
  type HistoryValue,
} from './history-screen.domain';

export const historyEventTypeTexts = {
  added: 'Added',
  edited: 'Edited',
  deleted: 'Deleted',
  archived: 'Archived',
  restored: 'Restored',
  statusChanged: 'Status changed',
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
    toField('Wait for done', waitForDone, on => toText(on ? 'On' : 'Off')),
  ].flat();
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

function toDueFormat(today: string) {
  return function toDue(due: Due | null): HistoryValue {
    const text = toDueText(due, today);
    return toText(text);
  };
}

function toStepOrderFormat(titles: Map<string, string>) {
  return function toStepOrder(order: string[] | null): HistoryValue {
    const ids = order ?? [];
    const items = ids.map(id => titles.get(id) ?? '');
    const known = items.filter(item => item !== '');
    return toList(known);
  };
}

function toText(text: string): HistoryValue {
  return { type: 'text', text };
}

function toList(items: string[]): HistoryValue {
  return { type: 'list', items };
}

function toTextOr(emptyText: string) {
  return function toTextValue(text: string | null): HistoryValue {
    const shown = text === null || text === '' ? emptyText : text;
    return toText(shown);
  };
}

function toYesNo(value: boolean | null): HistoryValue {
  return toText(value === true ? 'Yes' : 'No');
}

function toTaskStatus(status: TaskStatus | null): HistoryValue {
  return toText(status === null ? '' : taskStatusLabels[status]);
}

function toStepStatus(status: StepStatus | null): HistoryValue {
  return toText(status === null ? '' : stepStatusLabels[status]);
}

function toPriority(priority: TaskPriority | null): HistoryValue {
  return toText(taskPriorityLabels[priority ?? 'none']);
}

function toRepeat(repeat: Repeat | null): HistoryValue {
  if (repeat === null) {
    return toText('No repeat');
  }

  const text = toRepeatText(repeat);
  return toText(`Repeats ${text}`);
}

function toLength(seconds: number | null): HistoryValue {
  if (seconds === null) {
    return toText('None');
  }

  const text = formatEstimate(seconds);
  return toText(text);
}

function toLoops(count: number | null): HistoryValue {
  return toText(`${count ?? ''}`);
}

function toSteps(steps: HistoryStepValue[] | null): HistoryValue {
  const values = steps ?? [];
  const items = values.map(toStepText);
  return toList(items);
}

function toStepText({ title, estimateSeconds, loopCount }: HistoryStepValue): string {
  const loops = loopCount === 1 ? '' : ` × ${loopCount}`;
  const length = formatEstimate(estimateSeconds);
  return `${title} · ${length}${loops}`;
}

function toDueText(due: Due | null, today: string): string {
  if (due === null) {
    return 'No due date';
  }

  const time = due.time === null ? '' : ` ${due.time}`;
  const day = toDayText(due.date, today);
  return `${day}${time}`;
}
