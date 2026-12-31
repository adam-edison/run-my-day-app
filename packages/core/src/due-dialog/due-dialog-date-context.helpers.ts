import { assertEvent } from 'xstate';

import { toCalendarMonth, toShiftedMonth, toShortcutDate } from '../task/due-picker.helpers';
import { toMissedDue } from '../task/missed-due.helpers';
import { type DueDialogPieceInput, initialDueDialogContents } from './due-dialog.domain';
import { toDraftMonth } from './due-dialog.helpers';

export function toShiftedMonthContents({ context, event }: DueDialogPieceInput) {
  assertEvent(event, 'monthShifted');
  return { month: toShiftedMonth(context.month, event.change) };
}

export function toThisMonthContents({ event }: DueDialogPieceInput) {
  assertEvent(event, 'thisMonthPressed');
  return { month: toCalendarMonth(event.today) };
}

export function toShortcutContents({ event }: DueDialogPieceInput) {
  assertEvent(event, 'shortcutChosen');
  const draft = toShortcutDate(event.shortcut, event.today);
  return { draft, error: null, endsError: null, month: toCalendarMonth(draft) };
}

export function toPresetContents({ context, event }: DueDialogPieceInput) {
  assertEvent(event, 'presetChosen');
  const presetContents = { preset: event.preset, custom: null, endsError: null };
  return event.preset === 'none'
    ? presetContents
    : { ...presetContents, ...toRepeatStart(context) };
}

export function toDraftContents({ context, event }: DueDialogPieceInput) {
  assertEvent(event, 'draftChanged');
  const month = toDraftMonth(event.draft, context.month);
  return { draft: event.draft, error: null, endsError: null, month };
}

export function toOpenContents({ event }: DueDialogPieceInput) {
  assertEvent(event, 'opened');
  const { date, time, timeZone = null, isOptional } = event.due;
  const todayMonth = toCalendarMonth(event.today);
  return {
    ...initialDueDialogContents,
    today: event.today,
    openedDate: date,
    draft: date,
    timeDraft: time,
    timeZone,
    isOptional,
    clockStartTime: time,
    month: toDraftMonth(date, todayMonth),
    repeat: event.repeat,
    ifMissed: event.repeat?.type === 'dueDates' ? event.repeat.ifMissed : 'oweAll',
  };
}

export function toDayStartContents({ event }: DueDialogPieceInput) {
  assertEvent(event, 'dayStarted');
  return { today: event.today };
}

export function toMissedContents({ context, event }: DueDialogPieceInput) {
  assertEvent(event, 'missedChosen');
  const { isOptional, ifMissed } = context;
  return toMissedDue(event.choice, { isOptional, ifMissed });
}

export function toRepeatStart(context: DueDialogPieceInput['context']) {
  if (context.draft.trim() !== '') {
    return {};
  }

  return {
    draft: context.today,
    error: null,
    timeError: null,
    month: toCalendarMonth(context.today),
  };
}
