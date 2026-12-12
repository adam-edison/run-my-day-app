import { RRuleTemporal } from 'rrule-temporal';
import { Temporal } from 'temporal-polyfill';

import type { DayOfTheWeek } from '../day-and-time/day-and-time.domain';
import type {
  MonthlyOn,
  NextDueDate,
  NextDueDateInput,
  Repeat,
  RepeatEnds,
  RepeatRule,
  RuleParts,
  RuleSearch,
} from './repeat.domain';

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

export function toNextDueDate({
  repeat,
  dueDate,
  today,
  firstDayOfWeek,
}: NextDueDateInput): NextDueDate {
  const isByCompletion = repeat.type === 'rule' && repeat.basis === 'completionDate';
  const start = isByCompletion ? today : dueDate;
  const missedAfter = repeat.ifMissed === 'oweAll' ? dueDate : toLaterDate(dueDate, today);
  const after = isByCompletion ? today : missedAfter;

  if (repeat.type === 'dates') {
    const date = repeat.dates.find(listed => Temporal.PlainDate.compare(listed, after) > 0);
    return date === undefined ? { type: 'ended' } : { type: 'next', date };
  }

  const date = toRuleDateAfter(repeat.rule, { start, after, firstDayOfWeek });
  return isBeforeEnd(repeat.ends, date) ? { type: 'next', date } : { type: 'ended' };
}

export function toRepeatAfterMove(repeat: Repeat): Repeat {
  if (repeat.type === 'dates' || repeat.ends.type !== 'afterRepeats') {
    return repeat;
  }

  const ends = { ...repeat.ends, repeats: repeat.ends.repeats - 1 };
  return { ...repeat, ends };
}

function toRuleDateAfter(rule: RepeatRule, { start, after, firstDayOfWeek }: RuleSearch): string {
  const parts = toRuleParts(rule);
  const wkst = weekdayCodes[firstDayOfWeek];
  const dtstart = toRuleMoment(start);
  const ruleSet = new RRuleTemporal({ ...parts, wkst, tzid: 'UTC', dtstart });
  const afterMoment = toRuleMoment(after);
  const next = ruleSet.next(afterMoment, false);

  if (next === null) {
    throw new Error('The repeat rule has no occurrence after the given date');
  }

  const nextText = next.toString();
  const nextMoment = Temporal.ZonedDateTime.from(nextText);
  const nextDate = nextMoment.toPlainDate();
  return nextDate.toString();
}

function isBeforeEnd(ends: RepeatEnds, next: string): boolean {
  if (ends.type === 'onDate') {
    return Temporal.PlainDate.compare(next, ends.date) <= 0;
  }

  if (ends.type === 'afterRepeats') {
    return ends.repeats > 1;
  }

  return true;
}

function toRuleParts(rule: RepeatRule): RuleParts {
  const { interval } = rule;

  if (rule.frequency === 'daily') {
    return { freq: 'DAILY', interval };
  }

  if (rule.frequency === 'weekly') {
    const byDay = rule.days.map(day => weekdayCodes[day]);
    return byDay.length === 0 ? { freq: 'WEEKLY', interval } : { freq: 'WEEKLY', interval, byDay };
  }

  if (rule.frequency === 'monthly') {
    const pattern = rule.on === null ? {} : toMonthlyPattern(rule.on);
    return { freq: 'MONTHLY', interval, ...pattern };
  }

  return { freq: 'YEARLY', interval };
}

function toMonthlyPattern({ position, day }: MonthlyOn): Omit<RuleParts, 'freq' | 'interval'> {
  if (day === 'day') {
    return { byMonthDay: [position] };
  }

  if (day === 'weekday') {
    return { byDay: workdayCodes, bySetPos: [position] };
  }

  return { byDay: [`${position}${weekdayCodes[day]}`] };
}

function toLaterDate(first: string, second: string): string {
  return Temporal.PlainDate.compare(first, second) >= 0 ? first : second;
}

function toRuleMoment(date: string): Temporal.ZonedDateTime {
  const plainDate = Temporal.PlainDate.from(date);
  return plainDate.toZonedDateTime('UTC');
}
