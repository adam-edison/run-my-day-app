import { toTimeZonePlace } from '../day-and-time/time-zone.helpers';
import { toDayAndTimeHistory, toTimeZoneAt, toUserDate } from '../day-and-time/user-date.helpers';
import { toDueText } from '../task/due-text.helpers';
import { toDueStatus } from '../task/due-status.helpers';
import { toDueHere } from '../task/due-zone.helpers';
import { toMissedText } from '../task/missed-due.helpers';
import { toRepeatEndLabel, toRepeatPatternLabel } from '../task/task-details-text.helpers';
import { toCountText } from '../task/task-estimate.helpers';
import { isLockedStatus } from '../task/task-lock.helpers';
import {
  type CompletionMoment,
  type DueDraft,
  dueDraftSchema,
  type TaskStatus,
} from '../task/task.domain';
import { toDueDraft } from './task-changes.helpers';
import type { TaskEditorDetails, TaskEditorDetailsInput } from './task-editor-details.domain';

export function toTaskEditorDetails(
  {
    due,
    completedDue,
    status,
    repeat,
    extraCompletions,
    lastCompletedAt,
    postponeCount,
  }: TaskEditorDetailsInput['task'],
  moment: TaskEditorDetailsInput['moment']
): TaskEditorDetails {
  const history = toDayAndTimeHistory(moment.dayAndTimeHistory, moment.deviceTimeZone);
  const today = toUserDate(history, moment.now);
  const shownDue = completedDue === null ? due : toDueDraft(completedDue);
  const isComingBack = repeat !== null || extraCompletions === true;
  return {
    dueText: toDraftDueText(shownDue, { history, now: moment.now }),
    timeZoneText: toDraftTimeZoneText(shownDue, { history, now: moment.now }),
    isOverdue: completedDue === null && isDraftOverdue({ due, status }, moment),
    repeatText: repeat === null ? '' : toRepeatPatternLabel(repeat),
    repeatEndText: repeat === null ? '' : toRepeatEndLabel(repeat, today),
    missedText: due.date.trim() === '' ? '' : toMissedText(due.isOptional, repeat),
    lastDoneText: isComingBack ? toLastDoneText(lastCompletedAt, { history, now: moment.now }) : '',
    postponedText: postponeCount === 0 ? '' : toCountText(postponeCount, 'time'),
  };
}

export function isDraftOverdue(
  { due, status }: { due: DueDraft; status: TaskStatus },
  moment: TaskEditorDetailsInput['moment']
): boolean {
  const parsed = dueDraftSchema.safeParse(due);

  if (!parsed.success || parsed.data === null || isLockedStatus(status)) {
    return false;
  }

  const history = toDayAndTimeHistory(moment.dayAndTimeHistory, moment.deviceTimeZone);
  return toDueStatus({ due: parsed.data, history, now: moment.now }) === 'overdue';
}

function toLastDoneText(
  lastCompletedAt: string | null,
  { history, now }: CompletionMoment
): string {
  if (lastCompletedAt === null) {
    return '';
  }

  const date = toUserDate(history, lastCompletedAt);
  const today = toUserDate(history, now);
  return toDueText({ due: { date, time: null, isOptional: false }, today });
}

function toDraftDueText(due: DueDraft, moment: CompletionMoment): string {
  const parsed = dueDraftSchema.safeParse(due);

  if (!parsed.success) {
    return `${due.date} ${due.time}`.trim();
  }

  if (parsed.data === null) {
    return '';
  }

  const today = toUserDate(moment.history, moment.now);
  return toDueText({ due: toDueHere(parsed.data, moment), today });
}

function toDraftTimeZoneText(due: DueDraft, { history, now }: CompletionMoment): string {
  const { time, timeZone } = dueDraftSchema.safeParse(due).data ?? {};

  if (timeZone === undefined) {
    return '';
  }

  const place = toTimeZonePlace(timeZone);
  return timeZone === toTimeZoneAt(history, now) ? place : `${time}, ${place}`;
}
