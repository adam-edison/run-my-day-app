import { Temporal } from 'temporal-polyfill';

import { type DayOfTheWeek, daysOfTheWeek } from '../day-and-time/day-and-time.domain';
import type { DateShortcut, WeekdayHeader } from './due-picker.domain';

const daysPerWeek = 7;

const calendarWeeks = 6;

const monthNames = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const weekdayLetters: Record<DayOfTheWeek, string> = {
  monday: 'M',
  tuesday: 'T',
  wednesday: 'W',
  thursday: 'T',
  friday: 'F',
  saturday: 'S',
  sunday: 'S',
};

const shortcutDurations: Record<DateShortcut, Temporal.DurationLike> = {
  today: { days: 0 },
  tomorrow: { days: 1 },
  nextWeek: { days: 7 },
  nextMonth: { months: 1 },
};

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

export function toWeekdayHeaders(firstDayOfWeek: DayOfTheWeek): WeekdayHeader[] {
  const start = daysOfTheWeek.indexOf(firstDayOfWeek);
  const days = [...daysOfTheWeek.slice(start), ...daysOfTheWeek.slice(0, start)];
  return days.map(day => ({ day, letter: weekdayLetters[day] }));
}

export function toCalendarWeeks(month: string, firstDayOfWeek: DayOfTheWeek): string[][] {
  const yearMonth = Temporal.PlainYearMonth.from(month);
  const first = yearMonth.toPlainDate({ day: 1 });
  const start = toWeekStart(first, firstDayOfWeek);
  return Array.from({ length: calendarWeeks }, (_, week) => toWeekDates(start, week));
}

export function toWeekStart(
  date: Temporal.PlainDate,
  firstDayOfWeek: DayOfTheWeek
): Temporal.PlainDate {
  const weekStart = daysOfTheWeek.indexOf(firstDayOfWeek) + 1;
  const offset = (date.dayOfWeek - weekStart + daysPerWeek) % daysPerWeek;
  return date.subtract({ days: offset });
}

function toWeekDates(start: Temporal.PlainDate, week: number): string[] {
  return Array.from({ length: daysPerWeek }, (_, day) => {
    const date = start.add({ days: week * daysPerWeek + day });
    return date.toString();
  });
}
