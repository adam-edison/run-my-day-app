import type { DayOfTheWeek } from '../day-and-time/day-and-time.domain';
import { presetRules } from './repeat-draft.helpers';
import type {
  MonthlyDay,
  MonthlyOn,
  MonthlyPosition,
  Repeat,
  RepeatRule,
  RuleRepeat,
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

const monthlyDayNames: Record<MonthlyDay, string> = {
  ...shortDayNames,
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

const basisNames: Record<RuleRepeat['basis'], string> = {
  dueDate: 'by due date',
  completionDate: 'by completion date',
};

const everyNames: Record<RepeatRule['frequency'], { one: string; many: string }> = {
  daily: { one: 'Daily', many: 'days' },
  weekly: { one: 'Weekly', many: 'weeks' },
  monthly: { one: 'Monthly', many: 'months' },
  yearly: { one: 'Yearly', many: 'years' },
};

export function toRepeatText(repeat: Repeat): string {
  if (repeat.type === 'dates') {
    return `On ${repeat.dates.length} set dates`;
  }

  return `${toRuleText(repeat.rule)} · ${basisNames[repeat.basis]}`;
}

function toRuleText(rule: RepeatRule): string {
  if (JSON.stringify(rule) === JSON.stringify(presetRules.weekdays)) {
    return 'Every weekday';
  }

  const names = everyNames[rule.frequency];
  const every = rule.interval === 1 ? names.one : `Every ${rule.interval} ${names.many}`;
  return `${every}${toPatternText(rule)}`;
}

function toPatternText(rule: RepeatRule): string {
  if (rule.frequency === 'weekly' && rule.days.length > 0) {
    const days = rule.days.map(day => shortDayNames[day]);
    return ` on ${days.join(', ')}`;
  }

  if (rule.frequency === 'monthly' && rule.on !== null) {
    return ` on the ${toMonthlyText(rule.on)}`;
  }

  return '';
}

function toMonthlyText({ position, day }: MonthlyOn): string {
  return `${positionNames[position]} ${monthlyDayNames[day]}`;
}
