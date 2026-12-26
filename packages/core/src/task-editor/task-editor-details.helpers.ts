import { toCalendarDate, toDayAndTimeHistory } from '../day-and-time/user-date.helpers';
import { toDueText } from '../task/due-text.helpers';
import { toDueStatus } from '../task/due-status.helpers';
import { toRepeatEndLabel, toRepeatPatternLabel } from '../task/task-details-text.helpers';
import { isLockedStatus } from '../task/task-lock.helpers';
import { type DueDraft, dueDraftSchema, type TaskStatus } from '../task/task.domain';
import { toDueDraft } from './task-changes.helpers';
import type { TaskEditorDetails, TaskEditorDetailsInput } from './task-editor-details.domain';

export function toTaskEditorDetails(
  { due, completedDue, status, repeat, lastCompletedAt }: TaskEditorDetailsInput['task'],
  moment: TaskEditorDetailsInput['moment']
): TaskEditorDetails {
  const history = toDayAndTimeHistory(moment.dayAndTimeHistory, moment.deviceTimeZone);
  const calendarToday = toCalendarDate(history, moment.now);
  const shownDue = completedDue === null ? due : toDueDraft(completedDue);
  const doneDate = lastCompletedAt === null ? null : toCalendarDate(history, lastCompletedAt);
  return {
    dueText: toDraftDueText(shownDue, calendarToday),
    isOverdue: completedDue === null && isDraftOverdue({ due, status }, moment),
    repeatText: repeat === null ? '' : toRepeatPatternLabel(repeat),
    repeatEndText: repeat === null ? '' : toRepeatEndLabel(repeat, calendarToday),
    lastDoneText:
      repeat === null || doneDate === null
        ? ''
        : toDueText({ due: { date: doneDate, time: null, isOptional: false }, calendarToday }),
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

function toDraftDueText(due: DueDraft, calendarToday: string): string {
  const parsed = dueDraftSchema.safeParse(due);

  if (!parsed.success) {
    return `${due.date} ${due.time}`.trim();
  }

  return parsed.data === null ? '' : toDueText({ due: parsed.data, calendarToday });
}
