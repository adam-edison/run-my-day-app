import { Temporal } from 'temporal-polyfill';

import { toShortDayName } from '../day-and-time/user-date.helpers';
import type { Repeat } from './repeat.domain';
import { toSentence, toShortRepeatText } from './repeat-text.helpers';
import type { DueTextInput } from './task.domain';

const nearbyDays = 6;

const nearbyWords: Record<number, string> = { 0: 'Today', 1: 'Tomorrow' };

const monthNames = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

export function toDueText({ due, calendarToday }: DueTextInput): string {
  const day = toDayWord(due.date, calendarToday);
  const time = due.time === null ? '' : ` ${due.time}`;
  return `${day}${time}`;
}

export function toDueChipText({ due, calendarToday }: DueTextInput): string {
  const today = Temporal.PlainDate.from(calendarToday);
  const daysAway = today.until(due.date).days;

  if (daysAway >= 0 && daysAway <= nearbyDays) {
    const day = daysAway === 0 ? 'Today' : toShortDayName(due.date);
    return due.time === null ? day : `${day} ${due.time}`;
  }

  const date = toMonthDayText(due.date, calendarToday);
  const isThisYear = Temporal.PlainDate.from(due.date).year === today.year;
  return due.time === null || !isThisYear ? date : `${date} ${due.time}`;
}

export function toNextDueText({ due, calendarToday }: DueTextInput): string {
  const daysAway = Temporal.PlainDate.from(calendarToday).until(due.date).days;
  const word = nearbyWords[daysAway] ?? toShortDayName(due.date);
  const time = due.time === null ? '' : ` ${due.time}`;
  return `${word}, ${toMonthDayText(due.date, calendarToday)}${time}`;
}

export function toRepeatChipText(repeat: Repeat): string {
  if (repeat.type === 'specificDates') {
    return 'On dates';
  }

  const text = toShortRepeatText(repeat);
  return toSentence(text);
}

export function toDayText(dueDate: string, today: string): string {
  const date = Temporal.PlainDate.from(dueDate);
  const todayDate = Temporal.PlainDate.from(today);
  const month = monthNames[date.month - 1] ?? '';
  const year = date.year === todayDate.year ? '' : ` ${date.year}`;
  return `${date.day} ${month}${year}`;
}

export function toMonthDayText(dueDate: string, calendarToday: string): string {
  const date = Temporal.PlainDate.from(dueDate);
  const month = monthNames[date.month - 1] ?? '';
  const year = date.year === Temporal.PlainDate.from(calendarToday).year ? '' : ` ${date.year}`;
  return `${month} ${date.day}${year}`;
}

function toDayWord(dueDate: string, calendarToday: string): string {
  const daysAway = Temporal.PlainDate.from(calendarToday).until(dueDate).days;

  if (daysAway === 0) {
    return 'Today';
  }

  if (daysAway === 1) {
    return 'Tomorrow';
  }

  if (Math.abs(daysAway) <= nearbyDays) {
    return toShortDayName(dueDate);
  }

  return toMonthDayText(dueDate, calendarToday);
}
