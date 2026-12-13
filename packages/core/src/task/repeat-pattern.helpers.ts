import { Temporal } from 'temporal-polyfill';

import { type DayOfTheWeek, daysOfTheWeek } from '../day-and-time/day-and-time.domain';
import type {
  CalendarRule,
  MonthlyOn,
  MonthlyOnChoice,
  MonthlyPosition,
  RulePreset,
} from './repeat.domain';

const weekdays = daysOfTheWeek.slice(0, 5);

const daysPerWeek = 7;

const lastNumberedDay = 28;

const positions = [1, 2, 3, 4] as const;

export function toPresetRule(preset: RulePreset, dueDate: string): CalendarRule {
  const date = Temporal.PlainDate.from(dueDate);

  if (preset === 'daily') {
    return { frequency: 'daily', interval: 1, skipWeekends: false };
  }

  if (preset === 'weekdays') {
    return { frequency: 'weekly', interval: 1, days: weekdays };
  }

  if (preset === 'weekly') {
    return { frequency: 'weekly', interval: 1, days: [toDayOfTheWeek(date)] };
  }

  if (preset === 'monthly') {
    return { frequency: 'monthly', interval: 1, on: { type: 'day', day: date.day } };
  }

  return { frequency: 'yearly', interval: 1, month: date.month, day: date.day };
}

export function toMonthlyOn(choice: MonthlyOnChoice, dueDate: string): MonthlyOn {
  const date = Temporal.PlainDate.from(dueDate);
  const day = toDayOfTheWeek(date);

  if (choice === 'day') {
    return { type: 'day', day: date.day };
  }

  if (choice === 'lastDay') {
    return { type: 'lastDay' };
  }

  if (choice === 'lastPosition') {
    return { type: 'position', position: -1, day };
  }

  return { type: 'position', position: toPosition(date.day), day };
}

export function toMonthlyOnChoices(dueDate: string): MonthlyOnChoice[] {
  const date = Temporal.PlainDate.from(dueDate);
  const hasNumbered = date.day <= lastNumberedDay;
  const hasLast = date.day > date.daysInMonth - daysPerWeek;
  const positions: MonthlyOnChoice[] = [];
  const numbered = hasNumbered ? positions.concat('position') : positions;
  const withLast = hasLast ? numbered.concat('lastPosition') : numbered;
  return ['day', ...withLast, 'lastDay'];
}

export function toDayOfTheWeek(date: Temporal.PlainDate): DayOfTheWeek {
  return daysOfTheWeek[date.dayOfWeek - 1] ?? 'monday';
}

function toPosition(day: number): Exclude<MonthlyPosition, -1> {
  const week = Math.ceil(day / daysPerWeek);
  const index = Math.min(week, positions.length) - 1;
  return positions[index] ?? 4;
}
