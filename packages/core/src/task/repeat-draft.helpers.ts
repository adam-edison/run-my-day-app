import { daysOfTheWeek } from '../day-and-time/day-and-time.domain';
import type {
  ChosenRepeatDraft,
  Repeat,
  RepeatDraft,
  RepeatPreset,
  RepeatRule,
  RulePreset,
} from './repeat.domain';

const weekdays = daysOfTheWeek.slice(0, 5);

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
  startDate: '',
};

export function toDraftRepeat(draft: ChosenRepeatDraft) {
  const { preset, basis, startDate } = draft;
  const rule = preset === 'custom' ? toCustomRule(draft) : presetRules[preset];
  return { rule, basis, startDate };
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

  const { rule, basis, startDate } = repeat;
  const preset = toPreset(rule);
  const interval = String(rule.interval);
  const days = rule.frequency === 'weekly' ? rule.days : [];
  const on = rule.frequency === 'monthly' ? rule.on : null;
  const monthlyOn = on === null ? 'dueDay' : 'position';
  const position = on?.position ?? emptyRepeatDraft.position;
  const positionDay = on?.day ?? emptyRepeatDraft.positionDay;
  const { frequency } = rule;
  return {
    preset,
    interval,
    frequency,
    days,
    monthlyOn,
    position,
    positionDay,
    basis,
    startDate,
  };
}

function toPreset(rule: RepeatRule): RepeatPreset {
  const ruleText = JSON.stringify(rule);
  const rulePresets = Object.keys(presetRules) as RulePreset[];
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
