import { Temporal } from 'temporal-polyfill';

import type { RepeatRule } from './repeat.domain';

const monthsInLeapCycle = 400 * 12;

const yearsInLeapCycle = 400;

export function hasOccurrence({
  rule,
  startDate,
}: {
  rule: RepeatRule;
  startDate: string;
}): boolean {
  const start = Temporal.PlainDate.from(startDate);

  if (rule.frequency === 'monthly' && rule.on.type === 'day') {
    const { day } = rule.on;
    const firstMonth = start.year * 12 + start.month - 1;
    const visits = Array.from({ length: monthsInLeapCycle }, (_, index) => index);
    return visits.some(index => {
      const month = firstMonth + index * rule.interval;
      const year = Math.floor(month / 12);
      return toDaysInMonth(year, (month % 12) + 1) >= day;
    });
  }

  if (rule.frequency === 'yearly') {
    const visits = Array.from({ length: yearsInLeapCycle }, (_, index) => index);
    return visits.some(index => {
      const year = start.year + index * rule.interval;
      return toDaysInMonth(year, rule.month) >= rule.day;
    });
  }

  return true;
}

function toDaysInMonth(year: number, month: number): number {
  const isLeapYear = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
  const februaryDays = isLeapYear ? 29 : 28;
  const days = [31, februaryDays, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return days[month - 1] ?? 0;
}
