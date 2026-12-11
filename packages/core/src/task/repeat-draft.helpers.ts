import { daysOfTheWeek } from '../day-and-time/day-and-time.domain';
import type { Repeat, RepeatDraft, RepeatPreset, RepeatRule, RulePreset } from './repeat.domain';
import type { Task } from './task.domain';

const weekdays = daysOfTheWeek.slice(0, 5);

const rulePresets: RulePreset[] = ['daily', 'weekdays', 'weekly', 'monthly', 'yearly'];

export const presetRules: Record<RulePreset, RepeatRule> = {
  daily: { frequency: 'daily', interval: 1 },
  weekdays: { frequency: 'weekly', interval: 1, days: weekdays },
  weekly: { frequency: 'weekly', interval: 1, days: [] },
  monthly: { frequency: 'monthly', interval: 1, on: null },
  yearly: { frequency: 'yearly', interval: 1 },
};

export const emptyRepeatDraft: RepeatDraft = {
  preset: 'none',
  interval: '1',
  frequency: 'daily',
  days: [],
  monthlyOn: 'dueDay',
  position: 1,
  positionDay: 'monday',
  basis: 'dueDate',
};

export function hasDueForRepeat({ due, repeat }: Pick<Task, 'due' | 'repeat'>): boolean {
  return repeat === null || due !== null;
}

export function toDraftRepeat(draft: RepeatDraft) {
  const { preset, basis } = draft;
  const rule = preset === 'custom' || preset === 'none' ? toCustomRule(draft) : presetRules[preset];
  return { rule, basis };
}

export function toRepeatDraft(repeat: Repeat | null): RepeatDraft {
  if (repeat === null) {
    return emptyRepeatDraft;
  }

  const { rule, basis } = repeat;
  const preset = toPreset(rule);
  const interval = String(rule.interval);
  const days = rule.frequency === 'weekly' ? rule.days : [];
  const on = rule.frequency === 'monthly' ? rule.on : null;
  const monthlyOn = on === null ? 'dueDay' : 'position';
  const position = on?.position ?? emptyRepeatDraft.position;
  const positionDay = on?.day ?? emptyRepeatDraft.positionDay;
  const { frequency } = rule;
  return { preset, interval, frequency, days, monthlyOn, position, positionDay, basis };
}

function toPreset(rule: RepeatRule): RepeatPreset {
  const ruleText = JSON.stringify(rule);
  const match = rulePresets.find(preset => JSON.stringify(presetRules[preset]) === ruleText);
  return match ?? 'custom';
}

function toCustomRule({
  interval,
  frequency,
  days,
  monthlyOn,
  position,
  positionDay,
}: RepeatDraft) {
  const count = interval === '' ? Number.NaN : Number(interval);

  if (frequency === 'weekly') {
    const chosenDays = daysOfTheWeek.filter(day => days.includes(day));
    return { frequency, interval: count, days: chosenDays };
  }

  if (frequency === 'monthly') {
    const on = monthlyOn === 'position' ? { position, day: positionDay } : null;
    return { frequency, interval: count, on };
  }

  return { frequency, interval: count };
}
