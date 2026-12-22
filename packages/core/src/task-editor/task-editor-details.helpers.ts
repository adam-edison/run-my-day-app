import { toCalendarDate, toDayAndTimeHistory } from '../day-and-time/user-date.helpers';
import { isDraftOverdue } from '../due-dialog/due-dialog.helpers';
import {
  toFullDayText,
  toFullDueText,
  toRepeatEndLabel,
  toRepeatPatternLabel,
} from '../task/task-details-text.helpers';
import { type DueDraft, dueDraftSchema } from '../task/task.domain';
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
    repeatEndText: repeat === null ? '' : toRepeatEndLabel(repeat),
    lastDoneText:
      repeat === null || doneDate === null ? '' : toFullDayText(doneDate, calendarToday),
  };
}

function toDraftDueText(due: DueDraft, calendarToday: string): string {
  const parsed = dueDraftSchema.safeParse(due);

  if (!parsed.success) {
    return `${due.date} ${due.time}`.trim();
  }

  return parsed.data === null ? '' : toFullDueText({ due: parsed.data, calendarToday });
}
