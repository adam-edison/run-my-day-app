import { assertEvent } from 'xstate';

import { toCalendarMonth, toShiftedMonth } from '../task/due-picker.helpers';
import type { CustomRepeatDraft, CustomRepeatPieceInput } from './custom-repeat.domain';
import { toDayOfTheWeek } from '../day-and-time/user-date.helpers';
import { readCustomIssues } from './custom-repeat.helpers';

export function isCustomInvalid({ context }: CustomRepeatPieceInput): boolean {
  return readCustomIssues(context.draft, context.dueDate).length > 0;
}

export function toCustomErrorContents({ context }: CustomRepeatPieceInput) {
  const [issue] = readCustomIssues(context.draft, context.dueDate);
  return { error: issue ?? null };
}

export function toTypeContents({ context, event }: CustomRepeatPieceInput) {
  assertEvent(event, 'typeChosen');
  return toChangedContents(context.draft, { type: event.repeatType });
}

export function toIntervalContents({ context, event }: CustomRepeatPieceInput) {
  assertEvent(event, 'intervalChanged');
  return toChangedContents(context.draft, { interval: event.interval });
}

export function toUnitContents({ context, event }: CustomRepeatPieceInput) {
  assertEvent(event, 'unitChosen');
  const { days } = context.draft;
  const dueWeekday = toDayOfTheWeek(context.dueDate);
  const unitDays = days.length > 0 ? days : [dueWeekday];
  return toChangedContents(context.draft, { unit: event.unit, days: unitDays });
}

export function toSkipWeekendsContents({ context }: CustomRepeatPieceInput) {
  return toChangedContents(context.draft, { skipWeekends: !context.draft.skipWeekends });
}

export function toDayContents({ context, event }: CustomRepeatPieceInput) {
  assertEvent(event, 'dayToggled');
  const days = toToggled(context.draft.days, event.day);
  return toChangedContents(context.draft, { days });
}

export function toMonthlyOnContents({ context, event }: CustomRepeatPieceInput) {
  assertEvent(event, 'monthlyOnChosen');
  return toChangedContents(context.draft, { monthlyOn: event.monthlyOn });
}

export function toDateContents({ context, event }: CustomRepeatPieceInput) {
  assertEvent(event, 'dateToggled');
  const dates = toToggled(context.draft.dates, event.date);
  return toChangedContents(context.draft, { dates });
}

export function toShiftedMonthContents({ context, event }: CustomRepeatPieceInput) {
  assertEvent(event, 'monthShifted');
  return { month: toShiftedMonth(context.month, event.change) };
}

export function toThisMonthContents({ event }: CustomRepeatPieceInput) {
  assertEvent(event, 'thisMonthPressed');
  return { month: toCalendarMonth(event.today) };
}

function toChangedContents(draft: CustomRepeatDraft, change: Partial<CustomRepeatDraft>) {
  return { draft: { ...draft, ...change }, error: null };
}

function toToggled<Item>(items: Item[], item: Item): Item[] {
  return items.includes(item) ? items.filter(chosen => chosen !== item) : [...items, item];
}
