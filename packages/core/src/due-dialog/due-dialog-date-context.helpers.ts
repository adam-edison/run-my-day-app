import { assertEvent } from 'xstate';

import { toCalendarMonth, toShiftedMonth, toShortcutDate } from '../task/due-picker.helpers';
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

export function toPresetContents({ event }: DueDialogPieceInput) {
  assertEvent(event, 'presetChosen');
  return { preset: event.preset, endsError: null };
}

export function toDraftContents({ context, event }: DueDialogPieceInput) {
  assertEvent(event, 'draftChanged');
  const month = toDraftMonth(event.draft, context.month);
  return { draft: event.draft, error: null, endsError: null, month };
}

export function isReturningFocus({ context, event }: DueDialogPieceInput): boolean {
  assertEvent(event, 'fieldFocused');
  return context.isReturningFocus;
}

export function toOpenContents({ event }: DueDialogPieceInput) {
  assertEvent(event, ['fieldFocused', 'opened']);
  const { date, time, isOptional } = event.due;
  const todayMonth = toCalendarMonth(event.today);
  return {
    ...initialDueDialogContents,
    openedDate: date,
    draft: date,
    timeDraft: time,
    isOptional,
    clockStartTime: time,
    month: toDraftMonth(date, todayMonth),
    repeat: event.repeat,
    ifMissed: event.repeat?.type === 'dueDates' ? event.repeat.ifMissed : 'oweAll',
  };
}

export function toOptionalContents({ event }: DueDialogPieceInput) {
  assertEvent(event, 'optionalSwitched');
  return { isOptional: event.isOptional };
}

export function toIfMissedContents({ event }: DueDialogPieceInput) {
  assertEvent(event, 'ifMissedChosen');
  return { ifMissed: event.ifMissed };
}
