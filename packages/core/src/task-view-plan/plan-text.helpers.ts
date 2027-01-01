import { Temporal } from 'temporal-polyfill';

import { dayNames, shortMonthNames } from '../day-and-time/day-and-time.domain';
import { toDayOfTheWeek, toShortDayName } from '../day-and-time/user-date.helpers';
import { toMonthDayText } from '../task/due-text.helpers';
import { formatEstimate } from '../task/task-estimate.helpers';
import type { PlanRange, PlanSpan } from './task-view-plan.domain';

const secondsPerMinute = 60;

export function toRangeTitle({ firstDay, lastDay }: PlanRange, span: PlanSpan): string {
  if (span === 'year') {
    return `${toShortMonthTitle(firstDay)} to ${toShortMonthTitle(lastDay)}`;
  }

  return `${toDateWithYear(firstDay)} to ${toDateWithYear(lastDay)}`;
}

export function toDayTitle(day: string): string {
  const dayOfTheWeek = toDayOfTheWeek(day);
  return `${dayNames[dayOfTheWeek]}, ${toShortDate(day)}`;
}

export function toDayName(day: string, today: string): string {
  return day === today ? 'Today' : toShortDayName(day);
}

export function toShortDate(day: string): string {
  return toMonthDayText(day, day);
}

export function toMonthCellName(month: string): string {
  const { month: number, year } = Temporal.PlainYearMonth.from(month);
  const name = shortMonthNames[number - 1] ?? '';
  return number === 1 ? `${name} ${year}` : name;
}

export function toRoundedTimeText(seconds: number): string {
  if (seconds < secondsPerMinute) {
    return formatEstimate(seconds);
  }

  return formatEstimate(Math.round(seconds / secondsPerMinute) * secondsPerMinute);
}

export function toCellTimeText(seconds: number): string {
  return toRoundedTimeText(seconds).replace('min', 'm');
}

function toShortMonthTitle(day: string): string {
  const { month, year } = Temporal.PlainDate.from(day);
  return `${shortMonthNames[month - 1] ?? ''} ${year}`;
}

function toDateWithYear(day: string): string {
  const { year } = Temporal.PlainDate.from(day);
  return `${toShortDate(day)} ${year}`;
}
