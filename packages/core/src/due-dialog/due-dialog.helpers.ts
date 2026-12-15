import { assertEvent } from 'xstate';

import {
  toCalendarDate,
  toDayAndTimeHistory,
  toFirstDayOfWeekAt,
} from '../day-and-time/user-date.helpers';
import { toCalendarMonth } from '../task/due-picker.helpers';
import type { RepeatChange, RepeatPreset } from '../task/repeat.domain';
import { toPresetRepeat, toRepeatPreset } from '../task/repeat-preset.helpers';
import { toShadedDates } from '../task/repeat-shading.helpers';
import { dueDateSchema, type DueDraft, dueDraftSchema } from '../task/task.domain';
import type {
  DialogDueInput,
  DueCalendarSettings,
  DueCalendarSettingsInput,
  DueDialogPieceInput,
  DueField,
  ShadedDialogDatesInput,
  ShownEndsInput,
  ShownPresetInput,
} from './due-dialog.domain';
import { isLastTime, readEndsIssues, withDraftEnds } from './due-dialog-ends.helpers';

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

export function toDraftMonth(draft: string, shownMonth: string): string {
  return dueDateSchema.safeParse(draft).success ? toCalendarMonth(draft) : shownMonth;
}

export function toDialogDueInput({ context, event }: DueDialogPieceInput): DialogDueInput {
  assertEvent(event, 'setPressed');
  return { due: event.due, field: context.field, draft: context.draft };
}

export function toDialogDue({ due, field, draft }: DialogDueInput): DueDraft {
  return draft.trim() === '' ? toClearedDue(due, field) : { ...due, [field]: draft };
}

export function toClearedDue(due: DueDraft, field: DueField): DueDraft {
  return field === 'date' ? { date: '', time: '' } : { ...due, time: '' };
}

export function readDraftIssues(input: DialogDueInput) {
  const dialogDue = toDialogDue(input);
  const issues = dueDraftSchema.safeParse(dialogDue).error?.issues ?? [];
  return issues.filter(({ path }) => path[0] === input.field);
}

export function toShownPreset({ draft, repeat, preset }: ShownPresetInput): RepeatPreset {
  return preset ?? toRepeatPreset(repeat, draft);
}

export function isEndsShown(context: ShownPresetInput): boolean {
  const preset = toShownPreset(context);
  const isSpecificDates = preset === 'custom' && context.repeat?.type === 'specificDates';
  return preset !== 'none' && !isSpecificDates;
}

export function toDialogRepeat({ context, event }: DueDialogPieceInput, due: DueDraft) {
  assertEvent(event, 'setPressed');
  return toDraftRepeat({ ...context, draft: due.date, repeat: event.repeat });
}

export function toShadedDialogDates(input: ShadedDialogDatesInput): string[] {
  const { field, draft, month, firstDayOfWeek } = input;

  if (field !== 'date') {
    return [];
  }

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
  const input = toDialogDueInput(piece);
  const due = toDialogDue(input);
  const { repeat } = toDialogRepeat(piece, due);
  const { today, firstDayOfWeek } = event;
  return readEndsIssues({ repeat, dueDate: due.date, today, firstDayOfWeek });
}

function toDraftRepeat({ draft, repeat, preset, ends }: ShownEndsInput): RepeatChange {
  const chosen =
    preset === null ? repeat : toPresetRepeat({ preset, dueDate: draft, repeat }).repeat;
  return { repeat: withDraftEnds(chosen, ends) };
}
