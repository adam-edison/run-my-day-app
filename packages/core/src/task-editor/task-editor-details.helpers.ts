import { toDayAndTimeHistory, toUserDate } from '../day-and-time/user-date.helpers';
import { toDueText } from '../task/due-text.helpers';
import { toDueStatus } from '../task/due-status.helpers';
import { toMissedText } from '../task/missed-due.helpers';
import { toRepeatEndLabel, toRepeatPatternLabel } from '../task/task-details-text.helpers';
import { toCountText } from '../task/task-estimate.helpers';
import { isLockedStatus } from '../task/task-lock.helpers';
import { type DueDraft, dueDraftSchema, type TaskStatus } from '../task/task.domain';
import { toDueDraft } from './task-changes.helpers';
import type { TaskEditorDetails, TaskEditorDetailsInput } from './task-editor-details.domain';

export function toTaskEditorDetails(
  {
    due,
    completedDue,
    status,
    repeat,
    lastCompletedAt,
    postponeCount,
  }: TaskEditorDetailsInput['task'],
  moment: TaskEditorDetailsInput['moment']
): TaskEditorDetails {
  const history = toDayAndTimeHistory(moment.dayAndTimeHistory, moment.deviceTimeZone);
  const today = toUserDate(history, moment.now);
  const shownDue = completedDue === null ? due : toDueDraft(completedDue);
  const doneDate = lastCompletedAt === null ? null : toUserDate(history, lastCompletedAt);
  return {
    dueText: toDraftDueText(shownDue, today),
    isOverdue: completedDue === null && isDraftOverdue({ due, status }, moment),
    repeatText: repeat === null ? '' : toRepeatPatternLabel(repeat),
    repeatEndText: repeat === null ? '' : toRepeatEndLabel(repeat, today),
    missedText: due.date.trim() === '' ? '' : toMissedText(due.isOptional, repeat),
    lastDoneText:
      repeat === null || doneDate === null
        ? ''
        : toDueText({ due: { date: doneDate, time: null, isOptional: false }, today }),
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

function toDraftDueText(due: DueDraft, today: string): string {
  const parsed = dueDraftSchema.safeParse(due);

  if (!parsed.success) {
    return `${due.date} ${due.time}`.trim();
  }

  return parsed.data === null ? '' : toDueText({ due: parsed.data, today });
}
