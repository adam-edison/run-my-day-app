import { Temporal } from 'temporal-polyfill';
import { z } from 'zod';

import { type DayOfTheWeek, daysOfTheWeek } from '../day-and-time/day-and-time.domain';
import {
  type CompletionUnit,
  completionUnitSchema,
  type CustomUnit,
  type MonthlyOn,
  type Repeat,
  type RepeatDraft,
  type RepeatPreset,
  type RepeatRule,
  repeatSchema,
  type RulePreset,
  rulePresetSchema,
} from './repeat.domain';
import type { Due, Task } from './task.domain';

const weekdays = daysOfTheWeek.slice(0, 5);

const rulePresets = rulePresetSchema.options;

const completionUnits: Record<CompletionUnit, CustomUnit> = {
  days: 'daysAfterCompletion',
  weeks: 'weeksAfterCompletion',
  months: 'monthsAfterCompletion',
  years: 'yearsAfterCompletion',
};

export const emptyRepeatDraft: RepeatDraft = {
  preset: 'none',
  interval: '1',
  unit: 'weeks',
  days: [],
  monthlyOn: 'day',
  dayOfMonth: 1,
  month: 1,
  position: 1,
  positionDay: 'monday',
  startDate: '',
};

export function hasDueForRepeat({ due, repeat }: Pick<Task, 'due' | 'repeat'>): boolean {
  return repeat === null || due !== null;
}

export function withDraftRepeat<Changes extends { due: Due | null; repeat: RepeatDraft }>(
  changes: Changes,
  context: z.RefinementCtx
) {
  const { due, repeat } = changes;

  if (repeat.preset === 'none' || due === null) {
    return { ...changes, repeat: null };
  }

  const draftRepeat = toDraftRepeat(repeat, due.date);
  const parsed = repeatSchema.safeParse(draftRepeat);

  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      context.addIssue({ code: 'custom', message: issue.message, path: ['repeat', ...issue.path] });
    }

    return z.NEVER;
  }

  return { ...changes, repeat: parsed.data };
}

export function toPresetRule(preset: RulePreset, anchorDate: string): RepeatRule {
  const date = Temporal.PlainDate.from(anchorDate);

  if (preset === 'daily') {
    return { frequency: 'weekly', interval: 1, days: [...daysOfTheWeek] };
  }

  if (preset === 'weekdays') {
    return { frequency: 'weekly', interval: 1, days: weekdays };
  }

  if (preset === 'weekly') {
    return { frequency: 'weekly', interval: 1, days: [toDayOfTheWeek(anchorDate)] };
  }

  if (preset === 'monthly') {
    return { frequency: 'monthly', interval: 1, on: { type: 'day', day: date.day } };
  }

  return { frequency: 'yearly', interval: 1, month: date.month, day: date.day };
}

export function toRestartedRepeat<Draft extends { repeat: RepeatDraft }>(
  previous: Draft,
  draft: Draft
): Draft {
  const previousRule = { ...previous.repeat, startDate: '' };
  const rule = { ...draft.repeat, startDate: '' };
  const isRuleChanged = JSON.stringify(previousRule) !== JSON.stringify(rule);
  return isRuleChanged ? { ...draft, repeat: { ...draft.repeat, startDate: '' } } : draft;
}

export function toRepeatDraft(repeat: Repeat | null): RepeatDraft {
  if (repeat === null) {
    return emptyRepeatDraft;
  }

  const { rule, startDate } = repeat;
  const fields = { ...toRuleFields(rule), startDate };
  return { ...fields, preset: toPreset(fields) };
}

function toDraftRepeat(draft: RepeatDraft, dueDate: string) {
  const startDate = draft.startDate === '' ? dueDate : draft.startDate;
  const { preset } = draft;
  const isPreset = preset !== 'none' && preset !== 'custom';
  const rule = isPreset ? toPresetRule(preset, startDate) : toCustomRule(draft);
  return { rule, startDate };
}

function toDayOfTheWeek(isoDate: string): DayOfTheWeek {
  const date = Temporal.PlainDate.from(isoDate);
  return daysOfTheWeek[date.dayOfWeek - 1] ?? 'monday';
}

function toRuleFields(rule: RepeatRule): RepeatDraft {
  const fields = { ...emptyRepeatDraft, interval: String(rule.interval) };

  if (rule.frequency === 'weekly') {
    return { ...fields, unit: 'weeks', days: rule.days };
  }

  if (rule.frequency === 'monthly') {
    return { ...fields, unit: 'months', ...toMonthlyFields(rule.on) };
  }

  if (rule.frequency === 'yearly') {
    return { ...fields, unit: 'years', month: rule.month, dayOfMonth: rule.day };
  }

  return { ...fields, unit: completionUnits[rule.unit] };
}

function toMonthlyFields(on: MonthlyOn): Partial<RepeatDraft> {
  if (on.type === 'day') {
    return { monthlyOn: 'day', dayOfMonth: on.day };
  }

  if (on.type === 'lastDay') {
    return { monthlyOn: 'lastDay' };
  }

  return { monthlyOn: 'position', position: on.position, positionDay: on.day };
}

function toPreset(fields: RepeatDraft): RepeatPreset {
  const rule = toCustomRule(fields);
  const ruleText = JSON.stringify(rule);
  const match = rulePresets.find(preset => {
    const presetRule = toPresetRule(preset, fields.startDate);
    return JSON.stringify(presetRule) === ruleText;
  });
  return match ?? 'custom';
}

function toCustomRule(draft: RepeatDraft) {
  const { unit, days, dayOfMonth, month } = draft;
  const interval = draft.interval === '' ? Number.NaN : Number(draft.interval);

  if (unit === 'weeks') {
    const chosenDays = daysOfTheWeek.filter(day => days.includes(day));
    return { frequency: 'weekly' as const, interval, days: chosenDays };
  }

  if (unit === 'months') {
    return { frequency: 'monthly' as const, interval, on: toMonthlyOn(draft) };
  }

  if (unit === 'years') {
    return { frequency: 'yearly' as const, interval, month, day: dayOfMonth };
  }

  const completionUnit = completionUnitSchema.options.find(
    candidate => completionUnits[candidate] === unit
  );

  if (completionUnit === undefined) {
    throw new Error('The custom unit has no completion unit');
  }

  return { frequency: 'afterCompletion' as const, interval, unit: completionUnit };
}

function toMonthlyOn({ monthlyOn, dayOfMonth, position, positionDay }: RepeatDraft): MonthlyOn {
  if (monthlyOn === 'day') {
    return { type: 'day', day: dayOfMonth };
  }

  if (monthlyOn === 'lastDay') {
    return { type: 'lastDay' };
  }

  return { type: 'position', position, day: positionDay };
}
