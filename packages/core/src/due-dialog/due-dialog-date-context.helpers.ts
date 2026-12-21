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
    today: event.today,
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
