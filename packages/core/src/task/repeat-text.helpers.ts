import type { DayOfTheWeek } from '../day-and-time/day-and-time.domain';
import { presetRules } from './repeat-draft.helpers';
import type { MonthlyDay, MonthlyOn, MonthlyPosition, Repeat, RepeatRule } from './repeat.domain';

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

export function toRepeatText({ rule, basis }: Repeat): string {
  return `${toRuleText(rule)}, ${basisNames[basis]}`;
}

function toRuleText(rule: RepeatRule): string {
  if (JSON.stringify(rule) === JSON.stringify(presetRules.weekdays)) {
    return 'every weekday';
  }

  const names = everyNames[rule.frequency];
  const every = rule.interval === 1 ? names.one : `every ${rule.interval} ${names.many}`;
  return `${every}${toPatternText(rule)}`;
}

function toPatternText(rule: RepeatRule): string {
  if (rule.frequency === 'weekly' && rule.days.length > 0) {
    const days = rule.days.map(day => dayNames[day]);
    const list = new Intl.ListFormat('en', { type: 'conjunction' });
    return ` on ${list.format(days)}`;
  }

  if (rule.frequency === 'monthly' && rule.on !== null) {
    return ` on the ${toMonthlyText(rule.on)}`;
  }

  return '';
}

function toMonthlyText({ position, day }: MonthlyOn): string {
  return `${positionNames[position]} ${monthlyDayNames[day]}`;
}
