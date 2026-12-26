import { Temporal } from 'temporal-polyfill';

import {
  type DayOfTheWeek,
  dayNames,
  daysOfTheWeek,
  shortDayNames,
} from '../day-and-time/day-and-time.domain';
import {
  type CalendarRule,
  type CompletionUnit,
  type EndCount,
  frequencyUnits,
  type MonthlyOn,
  type MonthlyPosition,
  type Repeat,
  type RepeatEnds,
} from './repeat.domain';

const positionNames: Record<MonthlyPosition, string> = {
  1: '1st',
  2: '2nd',
  3: '3rd',
  4: '4th',
  [-1]: 'last',
};

const unitNames: Record<CompletionUnit, { one: string; many: string; every: string }> = {
  days: { one: 'day', many: 'days', every: 'daily' },
  weeks: { one: 'week', many: 'weeks', every: 'weekly' },
  months: { one: 'month', many: 'months', every: 'monthly' },
  years: { one: 'year', many: 'years', every: 'yearly' },
};

const shortUnitNames: Record<CompletionUnit, { one: string; many: string }> = {
  days: { one: 'day', many: 'days' },
  weeks: { one: 'wk', many: 'wks' },
  months: { one: 'mo', many: 'mos' },
  years: { one: 'yr', many: 'yrs' },
};

const monthNames = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const ordinalSuffixes: Record<Intl.LDMLPluralRule, string> = {
  zero: 'th',
  one: 'st',
  two: 'nd',
  few: 'rd',
  many: 'th',
  other: 'th',
};

const ordinalRules = new Intl.PluralRules('en', { type: 'ordinal' });

const workdays = daysOfTheWeek.slice(0, 5).join();

export function toRepeatText(repeat: Repeat): string {
  const endsText = repeat.type === 'specificDates' ? '' : toEndsText(repeat.ends);
  return `${toRepeatPatternText(repeat)}${endsText}`;
}

export function toRepeatPatternText(repeat: Repeat, toDayList = toFullDayList): string {
  if (repeat.type === 'specificDates') {
    const count = repeat.dates.length;
    return `on ${count} specific ${count === 1 ? 'date' : 'dates'}`;
  }

  if (repeat.type === 'completionDate') {
    const names = unitNames[repeat.unit];
    const unit = repeat.interval === 1 ? names.one : names.many;
    return `${repeat.interval} ${unit} after completion`;
  }

  return toRuleText(repeat.rule, toDayList);
}

export function toShortRepeatText(repeat: Repeat): string {
  if (repeat.type === 'specificDates') {
    return 'dates';
  }

  if (repeat.type === 'completionDate') {
    return `${toShortUnitText(repeat.interval, repeat.unit)} after done`;
  }

  return toShortRuleText(repeat.rule);
}

export function toRuleLabel(rule: CalendarRule): string {
  const text = toRuleText(rule, toFullDayList);
  return toSentence(text);
}

export function toLabelDayList(days: DayOfTheWeek[]): string {
  return days.length > 1 ? days.map(day => shortDayNames[day]).join(', ') : toFullDayList(days);
}

export function toMonthlyText(on: MonthlyOn, names = dayNames): string {
  if (on.type === 'day') {
    return toOrdinalText(on.day);
  }

  if (on.type === 'lastDay') {
    return 'last day';
  }

  return `${positionNames[on.position]} ${names[on.day]}`;
}

export function toOrdinalText(number: number): string {
  return `${number}${ordinalSuffixes[ordinalRules.select(number)]}`;
}

export function toSentence(text: string): string {
  return `${text.charAt(0).toUpperCase()}${text.slice(1)}`;
}

function toEndCountText({ count, completedCount }: EndCount): string {
  const times = `${count} ${count === 1 ? 'time' : 'times'}`;
  return `${times} · ${completedCount} done, ${count - completedCount} left`;
}

function toShortRuleText(rule: CalendarRule): string {
  if (rule.frequency === 'daily' && rule.skipWeekends && rule.interval === 1) {
    return 'weekdays';
  }

  if (rule.frequency === 'weekly' && rule.interval === 1) {
    return toShortDaysText(rule.days);
  }

  const unit = frequencyUnits[rule.frequency];
  return rule.interval === 1 ? unitNames[unit].every : toShortUnitText(rule.interval, unit);
}

function toShortDaysText(days: DayOfTheWeek[]): string {
  if (days.length === daysOfTheWeek.length) {
    return 'daily';
  }

  if (days.join() === workdays) {
    return 'weekdays';
  }

  return days.map(day => shortDayNames[day]).join(', ');
}

function toShortUnitText(interval: number, unit: CompletionUnit): string {
  const names = shortUnitNames[unit];
  return `${interval} ${interval === 1 ? names.one : names.many}`;
}

function toRuleText(rule: CalendarRule, toDayList: (days: DayOfTheWeek[]) => string): string {
  if (rule.frequency === 'weekly' && rule.interval === 1 && rule.days.join() === workdays) {
    return 'every weekday';
  }

  const names = unitNames[frequencyUnits[rule.frequency]];
  const every = rule.interval === 1 ? names.every : `every ${rule.interval} ${names.many}`;

  if (rule.frequency === 'daily') {
    return rule.skipWeekends ? `${every}, skipping weekends` : every;
  }

  return `${every} on ${toPatternText(rule, toDayList)}`;
}

function toPatternText(
  rule: Exclude<CalendarRule, { frequency: 'daily' }>,
  toDayList: (days: DayOfTheWeek[]) => string
): string {
  if (rule.frequency === 'weekly') {
    return toDayList(rule.days);
  }

  if (rule.frequency === 'monthly') {
    return `the ${toMonthlyText(rule.on)}`;
  }

  return `${monthNames[rule.month - 1] ?? ''} ${rule.day}`;
}

function toEndsText(ends: RepeatEnds): string {
  if (ends.type === 'onDate') {
    const date = Temporal.PlainDate.from(ends.date);
    return `, until ${monthNames[date.month - 1] ?? ''} ${date.day}, ${date.year}`;
  }

  if (ends.type === 'afterCount') {
    return `, ${toEndCountText(ends)}`;
  }

  return '';
}

function toFullDayList(days: DayOfTheWeek[]): string {
  const list = new Intl.ListFormat('en', { type: 'conjunction' });
  const names = days.map(day => dayNames[day]);
  return list.format(names);
}
