import { assertEvent } from 'xstate';
import type { z } from 'zod';

import {
  toDayAndTimeHistory,
  toFirstDayOfWeekAt,
  toUserDate,
} from '../day-and-time/user-date.helpers';
import { toCalendarMonth } from '../task/due-picker.helpers';
import type { DueKind, MissedSetting } from '../task/missed-due.domain';
import { toMissedSetting } from '../task/missed-due.helpers';
import type { IfMissed, Repeat, RepeatChange, RepeatPreset } from '../task/repeat.domain';
import { customLabel, toPresetRepeat, toRepeatPreset } from '../task/repeat-preset.helpers';
import { toRepeatPatternLabel } from '../task/task-details-text.helpers';
import { keepCompletions, toCompletedCount } from '../task/repeat-completions.helpers';
import { toShadedDates } from '../task/repeat-shading.helpers';
import { type DueDraft, dueDateSchema, dueDraftSchema } from '../task/task.domain';
import {
  type DialogDueInput,
  type DueCalendarSettings,
  type DueCalendarSettingsInput,
  type DueDialogEffects,
  type DueDialogPieceInput,
  type ShadedDialogDatesInput,
  type ShownEndsInput,
  type ShownMissedInput,
  type ShownPresetInput,
  unreadTimeNote,
} from './due-dialog.domain';
import { toCustomRepeat } from './custom-repeat.helpers';
import {
  isLastTime,
  readEndsIssues,
  endlessDraft,
  toEditedEnds,
  withDraftEnds,
} from './due-dialog-ends.helpers';
import { toFullTime } from './typed-time.helpers';

export function toDueCalendarSettings({
  dayAndTimeHistory,
  deviceTimeZone,
  now,
}: DueCalendarSettingsInput): DueCalendarSettings {
  const history = toDayAndTimeHistory(dayAndTimeHistory, deviceTimeZone);
  const today = toUserDate(history, now);
  const firstDayOfWeek = toFirstDayOfWeekAt(history, now);
  return { moment: { history, now }, today, firstDayOfWeek };
}

export function toDraftMonth(draft: string, shownMonth: string): string {
  return dueDateSchema.safeParse(draft).success ? toCalendarMonth(draft) : shownMonth;
}

export function toShownPreset({ draft, repeat, preset }: ShownPresetInput): RepeatPreset {
  return preset ?? toRepeatPreset(repeat, draft);
}

export function isEndsShown(context: ShownPresetInput): boolean {
  const kind = toShownKind(context);
  return kind !== 'oneTime' && kind !== 'specificDates';
}

export function isMissedShown({ draft }: Pick<ShownPresetInput, 'draft'>): boolean {
  return draft.trim() !== '';
}

export function toShownMissedSetting(context: ShownMissedInput): MissedSetting {
  const { isOptional, ifMissed } = context;
  return toMissedSetting({ kind: toShownKind(context), isOptional, ifMissed });
}

export function toCustomBoxText(context: ShownEndsInput): string {
  const { repeat } = toDraftRepeat({ ...context, ends: endlessDraft });
  return repeat === null ? customLabel : toRepeatPatternLabel(repeat);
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
  context: ShownEndsInput & DialogDueInput,
  { moment }: Pick<DueCalendarSettings, 'moment'>
): boolean {
  const date = context.draft.trim();
  const { repeat } = toDraftRepeat({ ...context, draft: date });
  const due = parseDialogDue(context).data ?? { date, time: null, isOptional: false };
  return isLastTime({ repeat, due, moment });
}

export function readDialogEndsIssues(piece: DueDialogPieceInput): string[] {
  const due = toDialogDue(piece.context);
  const { repeat } = toDialogRepeat(piece, due);
  return readEndsIssues({ repeat, dueDate: due.date });
}

export function isDraftInvalid({ context }: DueDialogPieceInput): boolean {
  return readDraftIssues(context).length > 0;
}

export function toDraftErrorContents({ context }: DueDialogPieceInput) {
  const issues = readDraftIssues(context);
  const dateIssue = issues.find(({ path }) => path[0] === 'date');
  const timeIssue = issues.find(({ path }) => path[0] === 'time');
  return {
    error: dateIssue?.message ?? null,
    timeError: timeIssue === undefined ? null : toTimeError(timeIssue),
  };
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

export function parseDialogDue(input: DialogDueInput) {
  const dialogDue = toDialogDue(input);
  return dueDraftSchema.safeParse(dialogDue);
}

function toShownKind(context: ShownPresetInput): DueKind {
  const preset = toShownPreset(context);

  if (preset === 'none') {
    return 'oneTime';
  }

  const type = context.custom === null ? context.repeat?.type : context.custom.type;
  return preset === 'custom' && type !== undefined ? type : 'dueDates';
}

function toDialogDue(input: DialogDueInput): DueDraft {
  const { openedDate, draft, timeDraft, timeZone, isOptional } = input;
  const time = toFullTime(timeDraft);

  if (draft.trim() !== '') {
    const isZoneKept = timeZone !== null && time.trim() !== '';
    const zoneFields = isZoneKept ? { timeZone } : {};
    return { date: draft, time, ...zoneFields, isOptional };
  }

  return { date: '', time: openedDate === '' ? time : '', isOptional: false };
}

function toDialogRepeat({ context, event }: DueDialogPieceInput, due: DueDraft) {
  assertEvent(event, 'setPressed');
  return toDraftRepeat({ ...context, draft: due.date, repeat: event.repeat });
}

function withIfMissed(repeat: Repeat | null, ifMissed: IfMissed) {
  return repeat?.type === 'dueDates' ? { ...repeat, ifMissed } : repeat;
}

function toTimeError({ code, message }: z.core.$ZodIssue): string {
  return code === 'invalid_format' ? unreadTimeNote : message;
}

function readDraftIssues(input: DialogDueInput) {
  return parseDialogDue(input).error?.issues ?? [];
}
