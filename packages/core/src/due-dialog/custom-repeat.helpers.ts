import { Temporal } from 'temporal-polyfill';

import { daysOfTheWeek } from '../day-and-time/day-and-time.domain';
import { toDayOfTheWeek } from '../day-and-time/user-date.helpers';
import {
  type CalendarRule,
  frequencyUnits,
  type MonthlyOn,
  type Repeat,
  repeatSchema,
} from '../task/repeat.domain';
import { toMonthlyText } from '../task/repeat-text.helpers';
import { toRepeatPatternLabel } from '../task/task-details-text.helpers';
import {
  type CustomRepeatDraft,
  emptyCustomRepeat,
  type MonthlyOnChoice,
  type MonthlyOnOption,
} from './custom-repeat.domain';

const daysPerWeek = 7;

const lastNumberedDay = 28;

const positions = [1, 2, 3, 4] as const;

const neverEnds = { type: 'never' } as const;

export function toCustomDraft(repeat: Repeat | null): CustomRepeatDraft {
  if (repeat === null) {
    return emptyCustomRepeat;
  }

  if (repeat.type === 'specificDates') {
    return { ...emptyCustomRepeat, type: 'specificDates', dates: repeat.dates };
  }

  if (repeat.type === 'completionDate') {
    const interval = String(repeat.interval);
    return { ...emptyCustomRepeat, type: 'completionDate', interval, unit: repeat.unit };
  }

  const { rule } = repeat;
  const interval = String(rule.interval);
  const fields = { ...emptyCustomRepeat, interval, unit: frequencyUnits[rule.frequency] };

  if (rule.frequency === 'daily') {
    return { ...fields, skipWeekends: rule.skipWeekends };
  }

  if (rule.frequency === 'weekly') {
    return { ...fields, days: rule.days };
  }

  if (rule.frequency === 'monthly') {
    return { ...fields, monthlyOn: toMonthlyOnChoice(rule.on) };
  }

  return fields;
}

export function toCustomRepeat(draft: CustomRepeatDraft, dueDate: string): Repeat {
  if (draft.type === 'specificDates') {
    return { type: 'specificDates', dates: [...draft.dates].sort() };
  }

  const text = draft.interval.trim();
  const interval = text === '' ? Number.NaN : Number(text);

  if (draft.type === 'completionDate') {
    return { type: 'completionDate', interval, unit: draft.unit, ends: neverEnds };
  }

  const rule = toCustomRule(draft, interval, dueDate);
  return { type: 'dueDates', rule, ifMissed: 'oweAll', ends: neverEnds };
}

export function readCustomIssues(draft: CustomRepeatDraft, dueDate: string): string[] {
  const repeat = toCustomRepeat(draft, dueDate);
  const parsed = repeatSchema.safeParse(repeat);
  return parsed.error?.issues.map(({ message }) => message) ?? [];
}

export function toMonthlyOnOptions(dueDate: string): MonthlyOnOption[] {
  const choices = toMonthlyOnChoices(dueDate);
  return choices.map(value => ({ value, label: toMonthlyOnLabel(value, dueDate) }));
}

export function toPageDraft(draft: CustomRepeatDraft, dueDate: string): CustomRepeatDraft {
  const monthlyOn = toOfferedMonthlyOn(draft.monthlyOn, dueDate);
  const dates = draft.dates.filter(date => date > dueDate);
  return { ...draft, monthlyOn, dates };
}

export function toFirstSpecificDate(dueDate: string): string {
  const date = Temporal.PlainDate.from(dueDate);
  return date.add({ days: 1 }).toString();
}

export function toCustomSummaryText(draft: CustomRepeatDraft, dueDate: string): string {
  if (readCustomIssues(draft, dueDate).length > 0) {
    return '';
  }

  const repeat = toCustomRepeat(draft, dueDate);
  return toRepeatPatternLabel(repeat);
}

function toMonthlyOnChoices(dueDate: string): MonthlyOnChoice[] {
  const date = Temporal.PlainDate.from(dueDate);
  const choices: MonthlyOnChoice[] = ['day'];

  if (date.day <= lastNumberedDay) {
    choices.push('position');
  }

  if (date.day > date.daysInMonth - daysPerWeek) {
    choices.push('lastPosition');
  }

  choices.push('lastDay');
  return choices;
}

function toOfferedMonthlyOn(choice: MonthlyOnChoice, dueDate: string): MonthlyOnChoice {
  if (toMonthlyOnChoices(dueDate).includes(choice)) {
    return choice;
  }

  return choice === 'position' ? 'lastPosition' : 'position';
}

function toMonthlyOnLabel(choice: MonthlyOnChoice, dueDate: string): string {
  const on = toMonthlyOn(choice, dueDate);
  return `On the ${toMonthlyText(on)}`;
}

function toCustomRule(draft: CustomRepeatDraft, interval: number, dueDate: string): CalendarRule {
  const { unit, days, skipWeekends, monthlyOn } = draft;

  if (unit === 'days') {
    return { frequency: 'daily', interval, skipWeekends };
  }

  if (unit === 'weeks') {
    const weekDays = daysOfTheWeek.filter(day => days.includes(day));
    return { frequency: 'weekly', interval, days: weekDays };
  }

  if (unit === 'months') {
    return { frequency: 'monthly', interval, on: toMonthlyOn(monthlyOn, dueDate) };
  }

  const date = Temporal.PlainDate.from(dueDate);
  return { frequency: 'yearly', interval, month: date.month, day: date.day };
}

function toMonthlyOn(chosen: MonthlyOnChoice, dueDate: string): MonthlyOn {
  const date = Temporal.PlainDate.from(dueDate);
  const choice = toOfferedMonthlyOn(chosen, dueDate);

  if (choice === 'day') {
    return { type: 'day', day: date.day };
  }

  if (choice === 'lastDay') {
    return { type: 'lastDay' };
  }

  const day = toDayOfTheWeek(dueDate);

  if (choice === 'lastPosition') {
    return { type: 'position', position: -1, day };
  }

  const week = Math.ceil(date.day / daysPerWeek);
  return { type: 'position', position: positions[week - 1] ?? 4, day };
}

function toMonthlyOnChoice(on: MonthlyOn): MonthlyOnChoice {
  if (on.type === 'position') {
    return on.position === -1 ? 'lastPosition' : 'position';
  }

  return on.type;
}
