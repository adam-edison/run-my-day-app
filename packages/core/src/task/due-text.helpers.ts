import { Temporal } from 'temporal-polyfill';

import { shortMonthNames } from '../day-and-time/day-and-time.domain';
import { toShortDayName } from '../day-and-time/user-date.helpers';
import type { Repeat } from './repeat.domain';
import { toOrdinalText, toSentence, toShortRepeatText } from './repeat-text.helpers';
import type { DueTextInput, RowDueTextInput } from './task.domain';

const nearbyDays = 6;

const nearbyWords: Record<number, string> = { 0: 'Today', 1: 'Tomorrow' };

export function toRowDueText({ due, today, dayStartsAt }: RowDueTextInput): string {
  const isBeforeDayStart = due.time !== null && due.time < dayStartsAt;
  const word = isBeforeDayStart ? undefined : nearbyWords[toDaysAway(due.date, today)];
  const day = word ?? toDayText(due.date, today);
  return withDueTime(day, due.time);
}

export function toDueText({ due, today }: DueTextInput): string {
  const otherDayText = toDayText(due.date, today);
  const day = toDatedDayText({ due, today }, otherDayText);
  return withDueTime(day, due.time);
}

export function toDueChipText({ due, today }: DueTextInput): string {
  const daysAway = toDaysAway(due.date, today);

  if (daysAway >= 0 && daysAway <= nearbyDays) {
    return toDueText({ due, today });
  }

  const date = toMonthDayText(due.date, today);
  const isThisYear = Temporal.PlainDate.from(due.date).year === Temporal.PlainDate.from(today).year;
  return isThisYear ? withDueTime(date, due.time) : date;
}

export function toNextDueText({ due, today }: DueTextInput): string {
  const dayName = toShortDayName(due.date);
  const otherDayText = `${dayName}, ${toMonthDayText(due.date, today)}`;
  const day = toDatedDayText({ due, today }, otherDayText);
  return withDueTime(day, due.time);
}

export function toRepeatChipText(repeat: Repeat): string {
  if (repeat.type === 'specificDates') {
    return 'On dates';
  }

  const text = toShortRepeatText(repeat);
  return toSentence(text);
}

export function toMonthDayText(dueDate: string, today: string): string {
  const date = Temporal.PlainDate.from(dueDate);
  const month = shortMonthNames[date.month - 1] ?? '';
  const year = date.year === Temporal.PlainDate.from(today).year ? '' : ` ${date.year}`;
  return `${month} ${date.day}${year}`;
}

export function toWeekdayAndDayText(date: string): string {
  const { day } = Temporal.PlainDate.from(date);
  return `${toShortDayName(date)} ${toOrdinalText(day)}`;
}

function toDatedDayText({ due, today }: DueTextInput, otherDayText: string): string {
  const word = nearbyWords[toDaysAway(due.date, today)];
  return word === undefined ? otherDayText : `${word} (${toWeekdayAndDayText(due.date)})`;
}

function toDayText(dueDate: string, today: string): string {
  const daysAway = toDaysAway(dueDate, today);
  return Math.abs(daysAway) <= nearbyDays
    ? toShortDayName(dueDate)
    : toMonthDayText(dueDate, today);
}

function toDaysAway(dueDate: string, today: string): number {
  return Temporal.PlainDate.from(today).until(dueDate).days;
}

function withDueTime(day: string, time: string | null): string {
  return time === null ? day : `${day} ${time}`;
}
