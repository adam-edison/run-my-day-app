import { RRuleTemporal } from 'rrule-temporal';
import { Temporal } from 'temporal-polyfill';

import type { DayOfTheWeek } from '../day-and-time/day-and-time.domain';
import type {
  CalendarRule,
  CompletionRepeat,
  MonthlyOn,
  NextOccurrence,
  NextOccurrenceInput,
  RepeatEnds,
  RuleOccurrenceInput,
  RuleParts,
  RuleRepeat,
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

const saturday = 6;

const ended = { type: 'ended' } as const;

export function toNextOccurrence(input: NextOccurrenceInput): NextOccurrence {
  const { repeat } = input;

  if (repeat.type === 'specificDates') {
    const dueDate = repeat.dates.find((date: string) => isAfter(date, input.dueDate));
    return dueDate === undefined ? ended : { type: 'moved', dueDate, repeat };
  }

  const dueDate = toNextDate({ ...input, repeat });
  return toEndedOccurrence(repeat, repeat.ends, dueDate);
}

export function isAfter(date: string, other: string): boolean {
  return Temporal.PlainDate.compare(date, other) > 0;
}

export function toRuleCalendar(
  rule: CalendarRule,
  dueDate: string,
  firstDayOfWeek: DayOfTheWeek
): RRuleTemporal {
  const wkst = weekdayCodes[firstDayOfWeek];
  const dtstart = toRuleMoment(dueDate);
  const parts = toRuleParts(rule);
  return new RRuleTemporal({ ...parts, wkst, tzid: 'UTC', dtstart });
}

export function isWeekend(date: string): boolean {
  return Temporal.PlainDate.from(date).dayOfWeek >= saturday;
}

export function toRuleMoment(date: string): Temporal.ZonedDateTime {
  return Temporal.PlainDate.from(date).toZonedDateTime('UTC');
}

export function toDateAfterCompletion(
  { unit, interval }: Pick<CompletionRepeat, 'unit' | 'interval'>,
  completedOn: string
): string {
  const completed = Temporal.PlainDate.from(completedOn);
  return completed.add({ [unit]: interval }).toString();
}

export function toEndedOccurrence(
  repeat: RuleRepeat,
  ends: RepeatEnds,
  dueDate: string
): NextOccurrence {
  if (ends.type === 'onDate') {
    return isAfter(dueDate, ends.date) ? ended : { type: 'moved', dueDate, repeat };
  }

  if (ends.type === 'never') {
    return { type: 'moved', dueDate, repeat };
  }

  const completedCount = ends.completedCount + 1;

  if (completedCount >= ends.count) {
    return ended;
  }

  const counted = { ...ends, completedCount };
  return { type: 'moved', dueDate, repeat: { ...repeat, ends: counted } };
}

function toNextDate({ repeat, dueDate, today, firstDayOfWeek }: RuleOccurrenceInput): string {
  if (repeat.type === 'completionDate') {
    return toDateAfterCompletion(repeat, today);
  }

  const { rule } = repeat;
  const calendar = toRuleCalendar(rule, dueDate, firstDayOfWeek);
  const isStayingOverdue = repeat.ifMissed === 'stayOverdue' && isAfter(today, dueDate);
  let next = toFollowingDate(calendar, isStayingOverdue ? today : dueDate);

  while (rule.frequency === 'daily' && rule.skipWeekends && isWeekend(next)) {
    next = toFollowingDate(calendar, next);
  }

  return next;
}

function toFollowingDate(calendar: RRuleTemporal, date: string): string {
  const moment = toRuleMoment(date);
  const next = calendar.next(moment, false);

  if (next === null) {
    throw new Error('The repeat rule has no occurrence after the given date');
  }

  return next.toPlainDate().toString();
}

function toRuleParts(rule: CalendarRule): RuleParts {
  const { interval } = rule;

  if (rule.frequency === 'daily') {
    return { freq: 'DAILY', interval };
  }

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

  return { byDay: [`${on.position}${weekdayCodes[on.day]}`] };
}
