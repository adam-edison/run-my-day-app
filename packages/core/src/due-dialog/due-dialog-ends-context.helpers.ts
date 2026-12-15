import { assertEvent } from 'xstate';

import { toCalendarMonth, toShiftedMonth } from '../task/due-picker.helpers';
import type { DueDialogPieceInput } from './due-dialog.domain';
import { readDialogEndsIssues, toDraftMonth } from './due-dialog.helpers';
import { toEditedEnds } from './due-dialog-ends.helpers';

export function isEndsInvalid(piece: DueDialogPieceInput): boolean {
  return readDialogEndsIssues(piece).length > 0;
}

export function toEndsErrorContents(piece: DueDialogPieceInput) {
  const [issue] = readDialogEndsIssues(piece);
  return { endsError: issue ?? null };
}

export function toEndsChoiceContents({ context, event }: DueDialogPieceInput) {
  assertEvent(event, 'endsChosen');
  return { ends: { ...toEditedEnds(context), choice: event.choice }, endsError: null };
}

export function toEndDateContents({ context, event }: DueDialogPieceInput) {
  assertEvent(event, ['endDateChanged', 'endDatePressed']);
  return { ends: { ...toEditedEnds(context), date: event.date }, endsError: null };
}

export function toEndCountContents({ context, event }: DueDialogPieceInput) {
  assertEvent(event, 'endCountChanged');
  return { ends: { ...toEditedEnds(context), count: event.count }, endsError: null };
}

export function toEndCalendarContents({ context, event }: DueDialogPieceInput) {
  assertEvent(event, 'endCalendarOpened');
  const todayMonth = toCalendarMonth(event.today);
  const dueMonth = toDraftMonth(context.draft, todayMonth);
  const { date } = toEditedEnds(context);
  return { endMonth: toDraftMonth(date, dueMonth) };
}

export function toShiftedEndMonthContents({ context, event }: DueDialogPieceInput) {
  assertEvent(event, 'endMonthShifted');
  return { endMonth: toShiftedMonth(context.endMonth, event.change) };
}

export function toEndThisMonthContents({ event }: DueDialogPieceInput) {
  assertEvent(event, 'endThisMonthPressed');
  return { endMonth: toCalendarMonth(event.today) };
}
