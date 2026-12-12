import { Temporal } from 'temporal-polyfill';

import type { DueTextInput } from './task.domain';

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
  return `due ${day}${time}`;
}

export function toDayText(dueDate: string, today: string): string {
  const date = Temporal.PlainDate.from(dueDate);
  const todayDate = Temporal.PlainDate.from(today);
  const month = monthNames[date.month - 1] ?? '';
  const year = date.year === todayDate.year ? '' : ` ${date.year}`;
  return `${date.day} ${month}${year}`;
}

function toDayWord(dueDate: string, calendarToday: string): string {
  const today = Temporal.PlainDate.from(calendarToday);
  const tomorrow = today.add({ days: 1 }).toString();

  if (dueDate === calendarToday) {
    return 'today';
  }

  if (dueDate === tomorrow) {
    return 'tomorrow';
  }

  return toDayText(dueDate, calendarToday);
}
