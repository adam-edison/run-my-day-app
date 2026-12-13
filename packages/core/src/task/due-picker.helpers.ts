import { Temporal } from 'temporal-polyfill';

import { type DayOfTheWeek, daysOfTheWeek } from '../day-and-time/day-and-time.domain';
import { toNextOccurrence } from './next-occurrence.helpers';
import { parseDraftRepeat, toRepeatDraft } from './repeat-draft.helpers';
import type {
  DateShortcut,
  SkippedOccurrence,
  SkippedOccurrenceInput,
  UpcomingDatesInput,
} from './repeat.domain';

const daysPerWeek = 7;

const calendarWeeks = 6;

const maxUpcomingDates = 60;

const minutesPerChoice = 30;

const choicesPerDay = 48;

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

export function toSkippedOccurrence({
  due,
  repeat,
  today,
  firstDayOfWeek,
}: SkippedOccurrenceInput): SkippedOccurrence {
  const saved = parseDraftRepeat(repeat, due.date);

  if (!saved.success) {
    return { type: 'ended' };
  }

  const dueDate = due.date;
  const next = toNextOccurrence({ repeat: saved.data, dueDate, today, firstDayOfWeek });

  if (next.type === 'ended') {
    return next;
  }

  const nextDraft = toRepeatDraft(next.repeat, next.dueDate);
  return { type: 'skipped', due: { ...due, date: next.dueDate }, repeat: nextDraft };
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
