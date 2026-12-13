import { Temporal } from 'temporal-polyfill';
import { z } from 'zod';

import {
  type CalendarRule,
  type MonthlyOn,
  type MonthlyOnChoice,
  type Repeat,
  type RepeatDraft,
  type RepeatEnds,
  type RepeatPreset,
  repeatSchema,
  rulePresetSchema,
} from './repeat.domain';
import { toMonthlyOn, toPresetRule } from './repeat-pattern.helpers';
import type { Due, Task } from './task.domain';

const rulePresets = rulePresetSchema.options;

const frequencyUnits = {
  daily: 'days',
  weekly: 'weeks',
  monthly: 'months',
  yearly: 'years',
} as const;

export const emptyRepeatDraft: RepeatDraft = {
  preset: 'none',
  type: 'dueDates',
  interval: '1',
  unit: 'days',
  days: [],
  monthlyOn: 'day',
  skipWeekends: false,
  dates: [],
  ends: 'never',
  endDate: '',
  endCount: '',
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

export function parseDraftRepeat(draft: RepeatDraft, dueDate: string) {
  const draftRepeat = draft.preset === 'none' ? null : toDraftRepeat(draft, dueDate);
  return repeatSchema.safeParse(draftRepeat);
}

export function toRepeatDraft(repeat: Repeat | null, dueDate: string | null): RepeatDraft {
  if (repeat === null) {
    return emptyRepeatDraft;
  }

  if (repeat.type === 'specificDates') {
    return { ...emptyRepeatDraft, preset: 'custom', type: 'specificDates', dates: repeat.dates };
  }

  const ends = toEndsFields(repeat.ends);

  if (repeat.type === 'completionDate') {
    const interval = String(repeat.interval);
    const fields = { type: 'completionDate' as const, interval, unit: repeat.unit };
    return { ...emptyRepeatDraft, ...ends, ...fields, preset: 'custom' };
  }

  const fields = { ...emptyRepeatDraft, ...ends, ...toRuleFields(repeat.rule) };
  return { ...fields, preset: toPreset(repeat.rule, dueDate) };
}

function toDraftRepeat(draft: RepeatDraft, dueDate: string) {
  const { preset } = draft;
  const ends = toEnds(draft);

  if (preset !== 'none' && preset !== 'custom') {
    return { type: 'dueDates', rule: toPresetRule(preset, dueDate), ends };
  }

  if (draft.type === 'specificDates') {
    return { type: 'specificDates', dates: draft.dates };
  }

  const interval = toNumber(draft.interval);

  if (draft.type === 'completionDate') {
    return { type: 'completionDate', interval, unit: draft.unit, ends };
  }

  return { type: 'dueDates', rule: toCustomRule(draft, interval, dueDate), ends };
}

function toCustomRule(draft: RepeatDraft, interval: number, dueDate: string) {
  const { unit, days, skipWeekends, monthlyOn } = draft;

  if (unit === 'days') {
    return { frequency: 'daily', interval, skipWeekends };
  }

  if (unit === 'weeks') {
    return { frequency: 'weekly', interval, days };
  }

  if (unit === 'months') {
    return { frequency: 'monthly', interval, on: toMonthlyOn(monthlyOn, dueDate) };
  }

  const date = Temporal.PlainDate.from(dueDate);
  return { frequency: 'yearly', interval, month: date.month, day: date.day };
}

function toEnds({ ends, endDate, endCount }: RepeatDraft) {
  if (ends === 'onDate') {
    return { type: 'onDate', date: endDate };
  }

  if (ends === 'afterCount') {
    return { type: 'afterCount', count: toNumber(endCount) };
  }

  return { type: 'never' };
}

function toEndsFields(ends: RepeatEnds): Partial<RepeatDraft> {
  if (ends.type === 'onDate') {
    return { ends: 'onDate', endDate: ends.date };
  }

  if (ends.type === 'afterCount') {
    return { ends: 'afterCount', endCount: String(ends.count) };
  }

  return { ends: 'never' };
}

function toRuleFields(rule: CalendarRule): Partial<RepeatDraft> {
  const fields = { interval: String(rule.interval), unit: frequencyUnits[rule.frequency] };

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

function toMonthlyOnChoice(on: MonthlyOn): MonthlyOnChoice {
  if (on.type === 'position') {
    return on.position === -1 ? 'lastPosition' : 'position';
  }

  return on.type;
}

function toPreset(rule: CalendarRule, dueDate: string | null): RepeatPreset {
  if (dueDate === null) {
    return 'custom';
  }

  const ruleText = JSON.stringify(rule);
  const match = rulePresets.find(preset => {
    const presetRule = toPresetRule(preset, dueDate);
    return JSON.stringify(presetRule) === ruleText;
  });
  return match ?? 'custom';
}

function toNumber(text: string): number {
  return text === '' ? Number.NaN : Number(text);
}
