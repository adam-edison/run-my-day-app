import { assertEvent } from 'xstate';

import { toCalendarMonth, toShiftedMonth } from '../task/due-picker.helpers';
import type { DueDialogPieceInput } from './due-dialog.domain';
import { readDialogEndsIssues, toDraftCompletedCount, toDraftMonth } from './due-dialog.helpers';
import { readCountIssues, toEditedEnds } from './due-dialog-ends.helpers';

export const endsGuards = { isEndsInvalid, isEndDateChosen, isEndCountChosen, isEndCountInvalid };

export function toCountErrorContents({ context }: DueDialogPieceInput) {
  const [issue] = readContextCountIssues(context);
  return { countError: issue ?? null };
}

export function toRestoredEndsContents({ context }: DueDialogPieceInput) {
  return { ends: context.endsBeforePicker, endsBeforePicker: null, countError: null };
}

export function toKeptCountContents({ context }: DueDialogPieceInput) {
  return { keptEndCount: toEditedEnds(context).count };
}

export function toReopenedCountContents({ context }: DueDialogPieceInput) {
  const edited = toEditedEnds(context);
  const count = context.keptEndCount ?? edited.count;
  return { ends: { ...edited, count }, keptEndCount: null };
}

export function toEndsErrorContents(piece: DueDialogPieceInput) {
  const [issue] = readDialogEndsIssues(piece);
  return { endsError: issue ?? null };
}

export function toEndsChoiceContents({ context, event }: DueDialogPieceInput) {
  assertEvent(event, 'endsChosen');
  const edited = toEditedEnds(context);
  return {
    ends: { ...edited, choice: event.choice },
    endsBeforePicker: edited,
    endsError: null,
    countError: null,
  };
}

export function toEndDateContents({ context, event }: DueDialogPieceInput) {
  assertEvent(event, 'endDatePressed');
  return { ends: { ...toEditedEnds(context), date: event.date }, endsError: null };
}

export function toEndCountContents({ context, event }: DueDialogPieceInput) {
  assertEvent(event, 'endCountChanged');
  return { ends: { ...toEditedEnds(context), count: event.count }, countError: null };
}

export function toEndCalendarContents({ context, event }: DueDialogPieceInput) {
  assertEvent(event, 'endsChosen');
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

function isEndsInvalid(piece: DueDialogPieceInput): boolean {
  return readDialogEndsIssues(piece).length > 0;
}

function isEndDateChosen({ event }: DueDialogPieceInput): boolean {
  assertEvent(event, 'endsChosen');
  return event.choice === 'onDate';
}

function isEndCountChosen({ event }: DueDialogPieceInput): boolean {
  assertEvent(event, 'endsChosen');
  return event.choice === 'afterCount';
}

function isEndCountInvalid({ context }: DueDialogPieceInput): boolean {
  return readContextCountIssues(context).length > 0;
}

function readContextCountIssues(context: DueDialogPieceInput['context']): string[] {
  const { count } = toEditedEnds(context);
  const completedCount = toDraftCompletedCount(context);
  return readCountIssues(count, completedCount);
}
