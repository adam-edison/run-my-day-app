import { Temporal } from 'temporal-polyfill';
import { z } from 'zod';

import { type DayOfTheWeek, daysOfTheWeek } from '../day-and-time/day-and-time.domain';
import { toMonthlyOn, toPresetRule } from './repeat-pattern.helpers';
import {
  type CalendarRule,
  type CompletionUnit,
  type MonthlyOn,
  type MonthlyOnChoice,
  type MonthlyPosition,
  type Repeat,
  type RepeatEnds,
  rulePresetSchema,
} from './repeat.domain';

export const shortDayNames: Record<DayOfTheWeek, string> = {
  monday: 'Mon',
  tuesday: 'Tue',
  wednesday: 'Wed',
  thursday: 'Thu',
  friday: 'Fri',
  saturday: 'Sat',
  sunday: 'Sun',
};

const dayNames: Record<DayOfTheWeek, string> = {
  monday: 'Monday',
  tuesday: 'Tuesday',
  wednesday: 'Wednesday',
  thursday: 'Thursday',
  friday: 'Friday',
  saturday: 'Saturday',
  sunday: 'Sunday',
};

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

const frequencyUnits = {
  daily: 'days',
  weekly: 'weeks',
  monthly: 'months',
  yearly: 'years',
} as const;

export const monthNames = [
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

const dateSchema = z.iso.date();

export function toRepeatText(repeat: Repeat): string {
  if (repeat.type === 'specificDates') {
    const count = repeat.dates.length;
    return `on ${count} specific ${count === 1 ? 'date' : 'dates'}`;
  }

  const endsText = toEndsText(repeat.ends);

  if (repeat.type === 'completionDate') {
    const names = unitNames[repeat.unit];
    const unit = repeat.interval === 1 ? names.one : names.many;
    return `${repeat.interval} ${unit} after completion${endsText}`;
  }

  return `${toRuleText(repeat.rule)}${endsText}`;
}

export function toPresetLabel(preset: string, dueDate: string): string {
  const parsed = rulePresetSchema.safeParse(preset);

  if (!parsed.success || !dateSchema.safeParse(dueDate).success) {
    return '';
  }

  const rule = toPresetRule(parsed.data, dueDate);
  const text = toRuleText(rule);
  return toSentence(text);
}

export function toMonthlyOnLabel(choice: MonthlyOnChoice, dueDate: string): string {
  if (!dateSchema.safeParse(dueDate).success) {
    return '';
  }

  const on = toMonthlyOn(choice, dueDate);
  return toSentence(`on the ${toMonthlyText(on)}`);
}

function toRuleText(rule: CalendarRule): string {
  if (rule.frequency === 'weekly' && rule.interval === 1 && rule.days.join() === workdays) {
    return 'every weekday';
  }

  const names = unitNames[frequencyUnits[rule.frequency]];
  const every = rule.interval === 1 ? names.every : `every ${rule.interval} ${names.many}`;

  if (rule.frequency === 'daily') {
    return rule.skipWeekends ? `${every}, skipping weekends` : every;
  }

  return `${every} on ${toPatternText(rule)}`;
}

function toPatternText(rule: Exclude<CalendarRule, { frequency: 'daily' }>): string {
  if (rule.frequency === 'weekly') {
    const list = new Intl.ListFormat('en', { type: 'conjunction' });
    const names = rule.days.map(day => dayNames[day]);
    return list.format(names);
  }

  if (rule.frequency === 'monthly') {
    return `the ${toMonthlyText(rule.on)}`;
  }

  return `${monthNames[rule.month - 1] ?? ''} ${rule.day}`;
}

function toMonthlyText(on: MonthlyOn): string {
  if (on.type === 'day') {
    return `${on.day}${ordinalSuffixes[ordinalRules.select(on.day)]}`;
  }

  if (on.type === 'lastDay') {
    return 'last day';
  }

  return `${positionNames[on.position]} ${dayNames[on.day]}`;
}

function toEndsText(ends: RepeatEnds): string {
  if (ends.type === 'onDate') {
    const date = Temporal.PlainDate.from(ends.date);
    return `, until ${monthNames[date.month - 1] ?? ''} ${date.day}, ${date.year}`;
  }

  if (ends.type === 'afterCount') {
    return `, ${ends.count} ${ends.count === 1 ? 'time' : 'times'} left`;
  }

  return '';
}

function toSentence(text: string): string {
  return `${text.charAt(0).toUpperCase()}${text.slice(1)}`;
}
