import { type DayOfTheWeek, daysOfTheWeek } from '../day-and-time/day-and-time.domain';
import { toPresetRule } from './repeat-draft.helpers';
import {
  type CalendarRule,
  type CompletionUnit,
  type MonthlyDay,
  type MonthlyOn,
  type MonthlyPosition,
  type RepeatDraft,
  type RepeatRule,
  repeatStartDateSchema,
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

const monthlyDayNames: Record<MonthlyDay, string> = { ...dayNames, weekday: 'weekday' };

const positionNames: Record<MonthlyPosition, string> = {
  1: '1st',
  2: '2nd',
  3: '3rd',
  4: '4th',
  [-1]: 'last',
};

const everyNames = {
  weekly: { one: 'weekly', many: 'weeks' },
  monthly: { one: 'monthly', many: 'months' },
  yearly: { one: 'yearly', many: 'years' },
};

const completionUnitNames: Record<CompletionUnit, { one: string; many: string }> = {
  days: { one: 'day', many: 'days' },
  weeks: { one: 'week', many: 'weeks' },
  months: { one: 'month', many: 'months' },
  years: { one: 'year', many: 'years' },
};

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

const allDays = daysOfTheWeek.join();

const workdays = daysOfTheWeek.slice(0, 5).join();

export function toRepeatText({ rule }: { rule: RepeatRule }): string {
  if (rule.frequency === 'afterCompletion') {
    const names = completionUnitNames[rule.unit];
    const unit = rule.interval === 1 ? names.one : names.many;
    return `${rule.interval} ${unit} after completion`;
  }

  if (rule.frequency === 'weekly' && rule.interval === 1) {
    const days = rule.days.join();

    if (days === allDays) {
      return 'daily';
    }

    if (days === workdays) {
      return 'every weekday';
    }
  }

  const names = everyNames[rule.frequency];
  const every = rule.interval === 1 ? names.one : `every ${rule.interval} ${names.many}`;
  return `${every} on ${toPatternText(rule)}`;
}

export function toPresetLabel(preset: string, repeat: RepeatDraft, dueDate: string): string {
  const parsed = rulePresetSchema.safeParse(preset);

  if (!parsed.success) {
    return '';
  }

  const isSaved = parsed.data === repeat.preset && repeat.startDate !== '';
  const anchorDate = isSaved ? repeat.startDate : dueDate;

  if (!repeatStartDateSchema.safeParse(anchorDate).success) {
    return '';
  }

  const rule = toPresetRule(parsed.data, anchorDate);
  const text = toRepeatText({ rule });
  return `${text.charAt(0).toUpperCase()}${text.slice(1)}`;
}

function toOrdinal(day: number): string {
  return `${day}${ordinalSuffixes[ordinalRules.select(day)]}`;
}

function toPatternText(rule: CalendarRule): string {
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
    return toOrdinal(on.day);
  }

  if (on.type === 'lastDay') {
    return 'last day';
  }

  return `${positionNames[on.position]} ${monthlyDayNames[on.day]}`;
}
