import { Temporal } from 'temporal-polyfill';

import { dayNames, shortMonthNames } from '../day-and-time/day-and-time.domain';
import { toDayOfTheWeek, toShortDayName } from '../day-and-time/user-date.helpers';
import { toMonthDayText } from '../task/due-text.helpers';
import { formatEstimate } from '../task/task-estimate.helpers';
import type { PlanRange, PlanSpan } from './task-view-plan.domain';

const secondsPerMinute = 60;

const minutesPerHour = 60;

export function toRangeTitle(
  { firstDay, lastDay }: PlanRange,
  span: PlanSpan,
  today: string
): string {
  if (span === 'year') {
    return `${toShortMonthTitle(firstDay)} to ${toShortMonthTitle(lastDay)}`;
  }

  const text = `${toShortDate(firstDay)} to ${toShortDate(lastDay)}`;
  return toYear(firstDay) === toYear(today) ? text : `${text} ${toYear(lastDay)}`;
}

export function toDayTitle(day: string): string {
  const dayOfTheWeek = toDayOfTheWeek(day);
  return `${dayNames[dayOfTheWeek]}, ${toShortDate(day)}`;
}

export function toShortDayTitle(day: string): string {
  return `${toShortDayName(day)}, ${toShortDate(day)}`;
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
  const minutes = Math.round(seconds / secondsPerMinute);
  const minutesLeft = minutes % minutesPerHour;

  if (minutes < minutesPerHour || minutesLeft === 0) {
    return toRoundedTimeText(seconds);
  }

  return `${Math.floor(minutes / minutesPerHour)} h ${minutesLeft}`;
}

function toShortMonthTitle(day: string): string {
  const { month, year } = Temporal.PlainDate.from(day);
  return `${shortMonthNames[month - 1] ?? ''} ${year}`;
}

function toYear(day: string): number {
  return Temporal.PlainDate.from(day).year;
}
