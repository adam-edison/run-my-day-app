import { RRuleTemporal } from 'rrule-temporal';
import { Temporal } from 'temporal-polyfill';

import type { DayOfTheWeek } from '../day-and-time/day-and-time.domain';
import type { CalendarRule, MonthlyOn, NextDueDateInput, RuleParts } from './repeat.domain';

const weekdayCodes: Record<DayOfTheWeek, string> = {
  monday: 'MO',
  tuesday: 'TU',
  wednesday: 'WE',
  thursday: 'TH',
  friday: 'FR',
  saturday: 'SA',
  sunday: 'SU',
};

const workdayCodes = ['MO', 'TU', 'WE', 'TH', 'FR'];

const periodUnits = {
  weekly: 'weeks',
  monthly: 'months',
  yearly: 'years',
} as const;

export function toNextDueDate({
  repeat,
  dueDate,
  today,
  firstDayOfWeek,
}: NextDueDateInput): string {
  const { rule, startDate } = repeat;

  if (rule.frequency === 'afterCompletion') {
    const completed = Temporal.PlainDate.from(today);
    return completed.add({ [rule.unit]: rule.interval }).toString();
  }

  const after = toLaterDate(dueDate, today);
  const periodStart = toPeriodStart(rule, startDate, after);
  const dtstart = toRuleMoment(periodStart);
  const wkst = weekdayCodes[firstDayOfWeek];
  const parts = toRuleParts(rule);
  const calendar = new RRuleTemporal({ ...parts, wkst, tzid: 'UTC', dtstart });
  const afterMoment = toRuleMoment(after);
  const next = calendar.next(afterMoment, false);

  if (next === null) {
    throw new Error('The repeat rule has no occurrence after the given date');
  }

  return next.toPlainDate().toString();
}

function toPeriodStart(rule: CalendarRule, startDate: string, after: string): string {
  const unit = periodUnits[rule.frequency];
  let start = Temporal.PlainDate.from(startDate);

  while (Temporal.PlainDate.compare(start, after) > 0) {
    start = start.subtract({ [unit]: rule.interval });
  }

  return start.toString();
}

function toRuleParts(rule: CalendarRule): RuleParts {
  const { interval } = rule;

  if (rule.frequency === 'weekly') {
    return { freq: 'WEEKLY', interval, byDay: rule.days.map(day => weekdayCodes[day]) };
  }

  if (rule.frequency === 'monthly') {
    return { freq: 'MONTHLY', interval, ...toMonthlyPattern(rule.on) };
  }

  return { freq: 'YEARLY', interval, byMonth: [rule.month], byMonthDay: [rule.day] };
}

function toMonthlyPattern(on: MonthlyOn): Omit<RuleParts, 'freq' | 'interval'> {
  if (on.type === 'day') {
    return { byMonthDay: [on.day] };
  }

  if (on.type === 'lastDay') {
    return { byMonthDay: [-1] };
  }

  if (on.day === 'weekday') {
    return { byDay: workdayCodes, bySetPos: [on.position] };
  }

  return { byDay: [`${on.position}${weekdayCodes[on.day]}`] };
}

function toLaterDate(first: string, second: string): string {
  return Temporal.PlainDate.compare(first, second) >= 0 ? first : second;
}

function toRuleMoment(date: string): Temporal.ZonedDateTime {
  return Temporal.PlainDate.from(date).toZonedDateTime('UTC');
}
