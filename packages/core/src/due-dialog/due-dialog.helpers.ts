import { assertEvent } from 'xstate';

import {
  toCalendarDate,
  toDayAndTimeHistory,
  toFirstDayOfWeekAt,
} from '../day-and-time/user-date.helpers';
import { toCalendarMonth } from '../task/due-picker.helpers';
import type { RepeatPreset } from '../task/repeat.domain';
import { toPresetRepeat, toRepeatPreset } from '../task/repeat-preset.helpers';
import { dueDateSchema, type DueDraft, dueDraftSchema } from '../task/task.domain';
import type {
  DialogDueInput,
  DueCalendarSettings,
  DueCalendarSettingsInput,
  DueDialogPieceInput,
  DueField,
  ShownPresetInput,
} from './due-dialog.domain';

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

export function toDialogRepeat({ context, event }: DueDialogPieceInput, due: DueDraft) {
  assertEvent(event, 'setPressed');
  const { field, preset } = context;

  if (field === 'time' || preset === null) {
    return { repeat: event.repeat };
  }

  return toPresetRepeat({ preset, dueDate: due.date, repeat: event.repeat });
}
