import { assertEvent } from 'xstate';

import {
  toCalendarDate,
  toDayAndTimeHistory,
  toFirstDayOfWeekAt,
} from '../day-and-time/user-date.helpers';
import { toDueStatus } from '../task/due-status.helpers';
import { toCalendarMonth } from '../task/due-picker.helpers';
import type { IfMissed, Repeat, RepeatChange, RepeatPreset } from '../task/repeat.domain';
import { customLabel, toPresetRepeat, toRepeatPreset } from '../task/repeat-preset.helpers';
import { toRepeatLabel } from '../task/repeat-text.helpers';
import { keepCompletions, toCompletedCount } from '../task/repeat-completions.helpers';
import { toShadedDates } from '../task/repeat-shading.helpers';
import { dueDateSchema, type DueDraft, dueDraftSchema, type TaskStatus } from '../task/task.domain';
import { isLockedStatus } from '../task/task-lock.helpers';
import type {
  DialogDueInput,
  DueCalendarSettings,
  DueCalendarSettingsInput,
  DueDialogEffects,
  DueDialogPieceInput,
  IfMissedShownInput,
  ShadedDialogDatesInput,
  ShownEndsInput,
  ShownPresetInput,
} from './due-dialog.domain';
import { toCustomRepeat } from './custom-repeat.helpers';
import {
  isLastTime,
  readEndsIssues,
  endlessDraft,
  toEditedEnds,
  withDraftEnds,
} from './due-dialog-ends.helpers';

export function toDueCalendarSettings({
  dayAndTimeHistory,
  deviceTimeZone,
  now,
}: DueCalendarSettingsInput): DueCalendarSettings {
  const history = toDayAndTimeHistory(dayAndTimeHistory, deviceTimeZone);
  const today = toCalendarDate(history, now);
  const firstDayOfWeek = toFirstDayOfWeekAt(history, now);
  return { today, firstDayOfWeek };
}

export function isDraftOverdue(
  { due, status }: { due: DueDraft; status: TaskStatus },
  moment: DueCalendarSettingsInput
): boolean {
  const parsed = dueDraftSchema.safeParse(due);

  if (!parsed.success || parsed.data === null || isLockedStatus(status)) {
    return false;
  }

  const history = toDayAndTimeHistory(moment.dayAndTimeHistory, moment.deviceTimeZone);
  return toDueStatus({ due: parsed.data, history, now: moment.now }) === 'overdue';
}

export function toDraftMonth(draft: string, shownMonth: string): string {
  return dueDateSchema.safeParse(draft).success ? toCalendarMonth(draft) : shownMonth;
}

export function toShownPreset({ draft, repeat, preset }: ShownPresetInput): RepeatPreset {
  return preset ?? toRepeatPreset(repeat, draft);
}

export function isEndsShown(context: ShownPresetInput): boolean {
  const preset = toShownPreset(context);
  const type = context.custom === null ? context.repeat?.type : context.custom.type;
  const isSpecificDates = preset === 'custom' && type === 'specificDates';
  return preset !== 'none' && !isSpecificDates;
}

export function isIfMissedShown(context: IfMissedShownInput): boolean {
  const { repeat } = toDraftRepeat(context);
  return repeat?.type === 'dueDates' && !context.isOptional;
}

export function toCustomBoxText(context: ShownEndsInput): string {
  const { repeat } = toDraftRepeat({ ...context, ends: endlessDraft });
  return repeat === null ? customLabel : toRepeatLabel(repeat);
}

export function toDraftCompletedCount(context: ShownEndsInput): number {
  const { repeat } = toDraftRepeat(context);
  return toCompletedCount(repeat);
}

export function setDialogDue(
  piece: DueDialogPieceInput,
  effects: Pick<DueDialogEffects, 'setDue'>
) {
  const dialogDue = toDialogDue(piece.context);
  const { repeat } = toDialogRepeat(piece, dialogDue);
  effects.setDue(dialogDue, repeat);
}

export function toShadedDialogDates(input: ShadedDialogDatesInput): string[] {
  const { draft, month, firstDayOfWeek } = input;
  const { repeat } = toDraftRepeat(input);
  return toShadedDates({ repeat, dueDate: draft, month, firstDayOfWeek });
}

export function isLastTimeChosen(
  context: ShownEndsInput,
  { today, firstDayOfWeek }: DueCalendarSettings
): boolean {
  const dueDate = context.draft.trim();
  const { repeat } = toDraftRepeat({ ...context, draft: dueDate });
  return isLastTime({ repeat, dueDate, today, firstDayOfWeek });
}

export function readDialogEndsIssues(piece: DueDialogPieceInput): string[] {
  const { event } = piece;
  assertEvent(event, 'setPressed');
  const due = toDialogDue(piece.context);
  const { repeat } = toDialogRepeat(piece, due);
  const { today, firstDayOfWeek } = event;
  return readEndsIssues({ repeat, dueDate: due.date, today, firstDayOfWeek });
}

export function isDraftInvalid({ context }: DueDialogPieceInput): boolean {
  return readDraftIssues(context).length > 0;
}

export function toDraftErrorContents({ context }: DueDialogPieceInput) {
  const issues = readDraftIssues(context);
  const dateIssue = issues.find(({ path }) => path[0] === 'date');
  const timeIssue = issues.find(({ path }) => path[0] === 'time');
  return { error: dateIssue?.message ?? null, timeError: timeIssue?.message ?? null };
}

export function toDraftRepeat(input: ShownEndsInput): RepeatChange {
  const { draft, repeat, preset, ends, custom } = input;

  if (preset === 'custom' && custom !== null) {
    const isDueDate = dueDateSchema.safeParse(draft).success;
    const chosen = isDueDate ? toCustomRepeat(custom, draft) : null;
    const editedEnds = toEditedEnds(input);
    const ended = withDraftEnds(chosen, editedEnds);
    const kept = keepCompletions(repeat, ended);
    return { repeat: withIfMissed(kept, input.ifMissed) };
  }

  const chosen =
    preset === null ? repeat : toPresetRepeat({ preset, dueDate: draft, repeat }).repeat;
  const ended = withDraftEnds(chosen, ends);
  const kept = keepCompletions(repeat, ended);
  return { repeat: withIfMissed(kept, input.ifMissed) };
}

function toDialogDue(input: DialogDueInput): DueDraft {
  const { openedDate, draft, timeDraft, isOptional } = input;

  if (draft.trim() !== '') {
    return { date: draft, time: timeDraft, isOptional };
  }

  return { date: '', time: openedDate === '' ? timeDraft : '', isOptional: false };
}

function toDialogRepeat({ context, event }: DueDialogPieceInput, due: DueDraft) {
  assertEvent(event, 'setPressed');
  return toDraftRepeat({ ...context, draft: due.date, repeat: event.repeat });
}

function withIfMissed(repeat: Repeat | null, ifMissed: IfMissed) {
  return repeat?.type === 'dueDates' ? { ...repeat, ifMissed } : repeat;
}

function readDraftIssues(input: DialogDueInput) {
  const dialogDue = toDialogDue(input);
  return dueDraftSchema.safeParse(dialogDue).error?.issues ?? [];
}
