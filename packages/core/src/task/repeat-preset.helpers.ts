import { Temporal } from 'temporal-polyfill';

import { daysOfTheWeek } from '../day-and-time/day-and-time.domain';
import { toDayOfTheWeek } from '../day-and-time/user-date.helpers';
import {
  type CalendarRule,
  type PresetRepeatInput,
  type Repeat,
  type RepeatChange,
  type RepeatEnds,
  type RepeatPreset,
  type RepeatPresetChoice,
  type RulePreset,
  repeatSchema,
  rulePresetSchema,
} from './repeat.domain';
import { toRuleLabel } from './repeat-text.helpers';
import { dueDateSchema } from './task.domain';

const rulePresets = rulePresetSchema.options;

const presetLabels: Record<RulePreset, string> = {
  daily: 'Daily',
  weekly: 'Weekly',
  weekdays: 'Every weekday',
  monthly: 'Monthly',
  yearly: 'Yearly',
};

const neverEnds: RepeatEnds = { type: 'never' };

const noRepeatLabel = "Doesn't repeat";

export const customLabel = 'Custom';

export function toRepeatPreset(repeat: Repeat | null, dueDate: string): RepeatPreset {
  if (repeat === null) {
    return 'none';
  }

  if (repeat.type !== 'dueDates' || !isDueDate(dueDate)) {
    return 'custom';
  }

  const ruleText = toRuleKey(repeat);
  const matches = rulePresets.filter(preset => {
    const presetRepeat = { ...repeat, rule: toPresetRule(preset, dueDate) };
    return toRuleKey(presetRepeat) === ruleText;
  });
  return ruleText === '' ? 'custom' : (matches[0] ?? 'custom');
}

export function toPresetRepeat({ preset, dueDate, repeat }: PresetRepeatInput): RepeatChange {
  if (preset === 'none' || !isDueDate(dueDate)) {
    return { repeat: null };
  }

  if (preset === 'custom') {
    return { repeat };
  }

  const ends = repeat === null || repeat.type === 'specificDates' ? neverEnds : repeat.ends;
  const ifMissed = repeat?.type === 'dueDates' ? repeat.ifMissed : 'oweAll';
  const rule = toPresetRule(preset, dueDate);
  return { repeat: { type: 'dueDates', rule, ifMissed, ends } };
}

export function toPresetChoices(dueDate: string): RepeatPresetChoice[] {
  const hasDate = isDueDate(dueDate);
  const choices: RepeatPresetChoice[] = rulePresets.map(value => ({
    value,
    label: hasDate ? toPresetLabel(value, dueDate) : presetLabels[value],
  }));
  return [
    { value: 'none', label: noRepeatLabel },
    ...choices,
    { value: 'custom', label: customLabel },
  ];
}

function toPresetRule(preset: RulePreset, dueDate: string): CalendarRule {
  const date = Temporal.PlainDate.from(dueDate);

  if (preset === 'daily') {
    return { frequency: 'daily', interval: 1, skipWeekends: false };
  }

  if (preset === 'weekdays') {
    return { frequency: 'weekly', interval: 1, days: daysOfTheWeek.slice(0, 5) };
  }

  if (preset === 'weekly') {
    return { frequency: 'weekly', interval: 1, days: [toDayOfTheWeek(dueDate)] };
  }

  if (preset === 'monthly') {
    return { frequency: 'monthly', interval: 1, on: { type: 'day', day: date.day } };
  }

  return { frequency: 'yearly', interval: 1, month: date.month, day: date.day };
}

function toPresetLabel(preset: RulePreset, dueDate: string): string {
  const rule = toPresetRule(preset, dueDate);
  return toRuleLabel(rule);
}

function toRuleKey(repeat: Repeat): string {
  const parsed = repeatSchema.safeParse(repeat);
  return parsed.success && parsed.data.type === 'dueDates' ? JSON.stringify(parsed.data.rule) : '';
}

function isDueDate(dueDate: string): boolean {
  return dueDateSchema.safeParse(dueDate).success;
}
