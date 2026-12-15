import { Temporal } from 'temporal-polyfill';

import { daysOfTheWeek, shortDayNames } from '../day-and-time/day-and-time.domain';
import type { DueTextInput } from './task.domain';

const nearbyDays = 6;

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

export function toDayText(dueDate: string, today: string): string {
  const date = Temporal.PlainDate.from(dueDate);
  const todayDate = Temporal.PlainDate.from(today);
  const month = monthNames[date.month - 1] ?? '';
  const year = date.year === todayDate.year ? '' : ` ${date.year}`;
  return `${date.day} ${month}${year}`;
}

export function toShortDayName(date: string): string {
  const { dayOfWeek } = Temporal.PlainDate.from(date);
  return shortDayNames[daysOfTheWeek[dayOfWeek - 1] ?? 'monday'];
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

function toMonthDayText(dueDate: string, calendarToday: string): string {
  const date = Temporal.PlainDate.from(dueDate);
  const month = monthNames[date.month - 1] ?? '';
  const year = date.year === Temporal.PlainDate.from(calendarToday).year ? '' : ` ${date.year}`;
  return `${month} ${date.day}${year}`;
}
