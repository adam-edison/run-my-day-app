import { Temporal } from 'temporal-polyfill';

import { shortDayNames, shortMonthNames } from '../day-and-time/day-and-time.domain';
import { toShortDayName } from '../day-and-time/user-date.helpers';
import { toMonthDayText } from './due-text.helpers';
import type { CalendarRule, Repeat } from './repeat.domain';
import {
  toMonthlyText,
  toRepeatPatternText,
  toSentence,
  toShortRepeatText,
} from './repeat-text.helpers';
import type { DueTextInput } from './task.domain';

export function toFullDueText({ due, calendarToday }: DueTextInput): string {
  const day = toFullDayText(due.date, calendarToday);
  return due.time === null ? day : `${day}, ${due.time}`;
}

export function toFullDayText(date: string, calendarToday: string): string {
  const { year, month, day } = Temporal.PlainDate.from(date);
  const isThisYear = year === Temporal.PlainDate.from(calendarToday).year;
  const monthDay = `${shortMonthNames[month - 1] ?? ''} ${day}`;
  return `${toShortDayName(date)}, ${monthDay}${isThisYear ? '' : `, ${year}`}`;
}

export function toRepeatPatternLabel(repeat: Repeat): string {
  const text = toRepeatPatternText(repeat);
  return toSentence(text);
}

export function toRepeatEndLabel(repeat: Repeat): string {
  if (repeat.type === 'specificDates') {
    return '';
  }

  const { ends } = repeat;

  if (ends.type === 'never') {
    return 'Never';
  }

  if (ends.type === 'onDate') {
    const date = Temporal.PlainDate.from(ends.date);
    return `On ${date.toLocaleString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}`;
  }

  const times = ends.count === 1 ? 'time' : 'times';
  return `After ${ends.count} ${times}, ${ends.count - ends.completedCount} left`;
}

export function toRowRepeatText(repeat: Repeat): string {
  if (repeat.type === 'specificDates') {
    return `on ${repeat.dates.length} ${repeat.dates.length === 1 ? 'date' : 'dates'}`;
  }

  if (repeat.type === 'completionDate') {
    return toShortRepeatText(repeat);
  }

  const short = toShortRepeatText(repeat);
  const every = repeat.rule.interval === 1 ? short : `every ${short}`;
  const days = toRowDaysText(repeat.rule);
  return days === '' ? every : `${every}, ${days}`;
}

export function toRowRepeatEndText(repeat: Repeat, calendarToday: string): string {
  if (repeat.type === 'specificDates' || repeat.ends.type === 'never') {
    return '';
  }

  const { ends } = repeat;
  return ends.type === 'onDate'
    ? `until ${toMonthDayText(ends.date, calendarToday)}`
    : `${ends.count - ends.completedCount} left`;
}

function toRowDaysText(rule: CalendarRule): string {
  if (rule.frequency === 'monthly') {
    return toMonthlyText(rule.on, shortDayNames);
  }

  if (rule.frequency === 'yearly') {
    return `${shortMonthNames[rule.month - 1] ?? ''} ${rule.day}`;
  }

  if (rule.interval === 1) {
    return '';
  }

  if (rule.frequency === 'daily') {
    return rule.skipWeekends ? 'no weekends' : '';
  }

  return rule.days.map(day => shortDayNames[day]).join(', ');
}
