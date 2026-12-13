import { Temporal } from 'temporal-polyfill';
import { z } from 'zod';

import { type DayOfTheWeek, daysOfTheWeek } from '../day-and-time/day-and-time.domain';
import { presetRules } from './repeat-draft.helpers';
import type {
  MonthlyDay,
  MonthlyOn,
  MonthlyPosition,
  Repeat,
  RepeatDraft,
  RepeatRule,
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

const monthlyDayNames: Record<MonthlyDay, string> = {
  ...dayNames,
  weekday: 'weekday',
  day: 'day',
};

const positionNames: Record<MonthlyPosition, string> = {
  1: '1st',
  2: '2nd',
  3: '3rd',
  4: '4th',
  [-1]: 'last',
};

const basisNames: Record<Repeat['basis'], string> = {
  dueDate: 'by due date',
  completionDate: 'by completion date',
};

const everyNames: Record<RepeatRule['frequency'], { one: string; many: string }> = {
  daily: { one: 'daily', many: 'days' },
  weekly: { one: 'weekly', many: 'weeks' },
  monthly: { one: 'monthly', many: 'months' },
  yearly: { one: 'yearly', many: 'years' },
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

const anchoredPresetSchema = z.enum(['weekly', 'monthly', 'yearly']);

export function toRepeatText(repeat: Repeat): string {
  return `${toRuleText(repeat)}, ${basisNames[repeat.basis]}`;
}

export function toPresetAnchorText(preset: string, repeat: RepeatDraft, dueDate: string): string {
  const frequency = anchoredPresetSchema.safeParse(preset);

  if (!frequency.success || repeat.basis === 'completionDate') {
    return '';
  }

  const isSaved = preset === repeat.preset && repeat.startDate !== '';
  return toAnchorText(frequency.data, isSaved ? repeat.startDate : dueDate);
}

function toAnchorText(frequency: RepeatRule['frequency'], isoDate: string): string {
  if (frequency === 'daily' || !z.iso.date().safeParse(isoDate).success) {
    return '';
  }

  const date = Temporal.PlainDate.from(isoDate);

  if (frequency === 'weekly') {
    const day = daysOfTheWeek[date.dayOfWeek - 1];
    return day === undefined ? '' : ` on ${dayNames[day]}`;
  }

  const ordinal = `${date.day}${ordinalSuffixes[ordinalRules.select(date.day)]}`;

  if (frequency === 'monthly') {
    return ` on the ${ordinal}`;
  }

  return ` on ${monthNames[date.month - 1] ?? ''} ${date.day}`;
}

function toRuleText(repeat: Repeat): string {
  const { rule } = repeat;

  if (JSON.stringify(rule) === JSON.stringify(presetRules.weekdays)) {
    return 'every weekday';
  }

  const names = everyNames[rule.frequency];
  const every = rule.interval === 1 ? names.one : `every ${rule.interval} ${names.many}`;
  return `${every}${toPatternText(repeat)}`;
}

function toPatternText({ rule, basis, startDate }: Repeat): string {
  if (rule.frequency === 'weekly' && rule.days.length > 0) {
    const days = rule.days.map(day => dayNames[day]);
    const list = new Intl.ListFormat('en', { type: 'conjunction' });
    return ` on ${list.format(days)}`;
  }

  if (rule.frequency === 'monthly' && rule.on !== null) {
    return ` on the ${toMonthlyText(rule.on)}`;
  }

  return basis === 'dueDate' ? toAnchorText(rule.frequency, startDate) : '';
}

function toMonthlyText({ position, day }: MonthlyOn): string {
  return `${positionNames[position]} ${monthlyDayNames[day]}`;
}
