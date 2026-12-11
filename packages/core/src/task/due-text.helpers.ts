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

export function toDueText({ due, status, today }: DueTextInput): string {
  const day = status === 'dueToday' ? 'today' : toDayText(due.date, today);
  const time = due.time === null ? '' : ` ${due.time}`;
  return `due ${day}${time}`;
}

function toDayText(dueDate: string, today: string): string {
  const date = Temporal.PlainDate.from(dueDate);
  const todayDate = Temporal.PlainDate.from(today);
  const month = monthNames[date.month - 1] ?? '';
  const year = date.year === todayDate.year ? '' : ` ${date.year}`;
  return `${date.day} ${month}${year}`;
}
