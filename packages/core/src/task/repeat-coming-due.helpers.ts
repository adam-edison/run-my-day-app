import { Temporal } from 'temporal-polyfill';

import type { RepeatDueInput } from './repeat.domain';

const calendarCycleYears = 400;

const calendarCycleMonths = calendarCycleYears * 12;

const cycleStartYear = 2000;

const shortestMonthDays = 28;

export function isRepeatComingDue({ due, repeat }: RepeatDueInput): boolean {
  if (due === null || repeat === null || repeat.type !== 'dueDates') {
    return true;
  }

  const { rule } = repeat;
  const start = Temporal.PlainDate.from(due.date);

  if (rule.frequency === 'monthly' && rule.on.type === 'day') {
    return hasMonthWithDay(start, rule.interval, rule.on.day);
  }

  if (rule.frequency === 'yearly') {
    return hasYearWithDay(start, rule.interval, { month: rule.month, day: rule.day });
  }

  return true;
}

export function isEndOnOrAfterDue({ due, repeat }: RepeatDueInput): boolean {
  if (due === null || repeat === null || repeat.type === 'specificDates') {
    return true;
  }

  const { ends } = repeat;
  return ends.type !== 'onDate' || Temporal.PlainDate.compare(ends.date, due.date) >= 0;
}

function hasMonthWithDay(start: Temporal.PlainDate, interval: number, day: number): boolean {
  if (day <= shortestMonthDays) {
    return true;
  }

  const isLaterThisMonth = day > start.day && day <= start.daysInMonth;
  return isLaterThisMonth || hasLaterMonth(start, interval, day);
}

function hasLaterMonth(start: Temporal.PlainDate, interval: number, day: number): boolean {
  const startIndex = (start.year % calendarCycleYears) * 12 + start.month - 1;

  for (let step = 1; step <= calendarCycleMonths; step += 1) {
    const index = (startIndex + step * interval) % calendarCycleMonths;
    const year = cycleStartYear + Math.floor(index / 12);
    const month = (index % 12) + 1;

    if (Temporal.PlainYearMonth.from({ year, month }).daysInMonth >= day) {
      return true;
    }
  }

  return false;
}

function hasYearWithDay(
  start: Temporal.PlainDate,
  interval: number,
  monthDay: { month: number; day: number }
): boolean {
  for (let step = 0; step <= calendarCycleYears; step += 1) {
    const year = cycleStartYear + ((start.year + step * interval) % calendarCycleYears);
    const month = Temporal.PlainYearMonth.from({ year, month: monthDay.month });
    const isLater = step > 0 || isLaterInYear(start, monthDay);

    if (isLater && month.daysInMonth >= monthDay.day) {
      return true;
    }
  }

  return false;
}

function isLaterInYear(start: Temporal.PlainDate, { month, day }: { month: number; day: number }) {
  return month > start.month || (month === start.month && day > start.day);
}
