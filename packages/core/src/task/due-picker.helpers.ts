import { Temporal } from 'temporal-polyfill';

import { type DayOfTheWeek, daysOfTheWeek } from '../day-and-time/day-and-time.domain';
import { toNextOccurrence } from './next-occurrence.helpers';
import { parseDraftRepeat } from './repeat-draft.helpers';
import { toDayOfTheWeek } from './repeat-pattern.helpers';
import { monthNames, toRepeatText } from './repeat-text.helpers';
import type {
  DateShortcut,
  PreviewDatesInput,
  RepeatDraft,
  UpcomingDatesInput,
} from './repeat.domain';

const daysPerWeek = 7;

const calendarWeeks = 6;

const maxUpcomingDates = 60;

const minutesPerChoice = 30;

const choicesPerDay = 48;

const previewMonths = 3;

const shortcutDurations: Record<DateShortcut, Temporal.DurationLike> = {
  today: { days: 0 },
  tomorrow: { days: 1 },
  nextWeek: { days: 7 },
  nextMonth: { months: 1 },
};

export const dueTimeChoices = Array.from({ length: choicesPerDay }, (_, index) =>
  toChoiceTime(index)
);

export function toShortcutDate(shortcut: DateShortcut, today: string): string {
  const date = Temporal.PlainDate.from(today);
  return date.add(shortcutDurations[shortcut]).toString();
}

export function toCalendarMonth(date: string): string {
  const plainDate = Temporal.PlainDate.from(date);
  return plainDate.toPlainYearMonth().toString();
}

export function toShiftedMonth(month: string, change: number): string {
  const yearMonth = Temporal.PlainYearMonth.from(month);
  return yearMonth.add({ months: change }).toString();
}

export function isInMonth(date: string, month: string): boolean {
  return toCalendarMonth(date) === month;
}

export function toMonthTitle(month: string): string {
  const yearMonth = Temporal.PlainYearMonth.from(month);
  const monthName = monthNames[yearMonth.month - 1] ?? '';
  return `${monthName} ${yearMonth.year}`;
}

export function toDateLabel(date: string): string {
  const plainDate = Temporal.PlainDate.from(date);
  const monthName = monthNames[plainDate.month - 1] ?? '';
  return `${monthName} ${plainDate.day}, ${plainDate.year}`;
}

export function toDayOfMonth(date: string): number {
  return Temporal.PlainDate.from(date).day;
}

export function toDueWeekday(date: string): DayOfTheWeek {
  const plainDate = Temporal.PlainDate.from(date);
  return toDayOfTheWeek(plainDate);
}

export function toWeekdayOrder(firstDayOfWeek: DayOfTheWeek): DayOfTheWeek[] {
  const start = daysOfTheWeek.indexOf(firstDayOfWeek);
  return [...daysOfTheWeek.slice(start), ...daysOfTheWeek.slice(0, start)];
}

export function toCalendarWeeks(month: string, firstDayOfWeek: DayOfTheWeek): string[][] {
  const yearMonth = Temporal.PlainYearMonth.from(month);
  const first = yearMonth.toPlainDate({ day: 1 });
  const weekStart = daysOfTheWeek.indexOf(firstDayOfWeek) + 1;
  const offset = (first.dayOfWeek - weekStart + daysPerWeek) % daysPerWeek;
  const start = first.subtract({ days: offset });
  return Array.from({ length: calendarWeeks }, (_, week) => toWeekDates(start, week));
}

export function toUpcomingDates({
  repeat,
  dueDate,
  firstDayOfWeek,
  lastDate,
}: UpcomingDatesInput): string[] {
  const dates: string[] = [];
  let current = { dueDate, repeat };

  while (dates.length < maxUpcomingDates) {
    const today = current.dueDate;
    const next = toNextOccurrence({ ...current, today, firstDayOfWeek });

    if (next.type === 'ended' || Temporal.PlainDate.compare(next.dueDate, lastDate) > 0) {
      return dates;
    }

    dates.push(next.dueDate);
    current = next;
  }

  return dates;
}

export function toPreviewDates({ dueDate, repeat, firstDayOfWeek }: PreviewDatesInput): string[] {
  const parsed = parseDraftRepeat(repeat, dueDate);

  if (!parsed.success) {
    return [];
  }

  const dueMonth = Temporal.PlainDate.from(dueDate).toPlainYearMonth();
  const lastMonth = dueMonth.add({ months: previewMonths });
  const lastDate = lastMonth.toPlainDate({ day: lastMonth.daysInMonth }).toString();
  return toUpcomingDates({ repeat: parsed.data, dueDate, firstDayOfWeek, lastDate });
}

export function hasLaterOccurrence({
  dueDate,
  repeat,
  firstDayOfWeek,
}: PreviewDatesInput): boolean {
  const parsed = parseDraftRepeat(repeat, dueDate);

  if (!parsed.success) {
    return false;
  }

  const input = { repeat: parsed.data, dueDate, today: dueDate, firstDayOfWeek };
  return toNextOccurrence(input).type === 'moved';
}

export function toDraftRepeatText(repeat: RepeatDraft, dueDate: string): string {
  const parsed = parseDraftRepeat(repeat, dueDate);
  return parsed.success ? toRepeatText(parsed.data, dueDate) : '';
}

function toWeekDates(start: Temporal.PlainDate, week: number): string[] {
  return Array.from({ length: daysPerWeek }, (_, day) => {
    const date = start.add({ days: week * daysPerWeek + day });
    return date.toString();
  });
}

function toChoiceTime(index: number): string {
  const time = Temporal.PlainTime.from('00:00').add({ minutes: index * minutesPerChoice });
  return time.toString({ smallestUnit: 'minute' });
}
