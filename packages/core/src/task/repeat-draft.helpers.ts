import { daysOfTheWeek } from '../day-and-time/day-and-time.domain';
import type {
  ChosenRepeatDraft,
  Repeat,
  RepeatDraft,
  RepeatPreset,
  RepeatRule,
  RulePreset,
  RuleRepeat,
} from './repeat.domain';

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
  dates: '',
  ifMissed: 'stayOverdue',
  ends: 'never',
  endDate: '',
  endRepeats: '',
};

export function toDraftRepeat(draft: ChosenRepeatDraft) {
  const { preset, basis, ifMissed } = draft;

  if (preset === 'dates') {
    return { type: 'dates', dates: toDraftDates(draft.dates), ifMissed };
  }

  const rule = preset === 'custom' ? toCustomRule(draft) : presetRules[preset];
  const ends = toDraftEnds(draft);
  return { type: 'rule', rule, basis, ifMissed, ends };
}

export function toRepeatDraft(repeat: Repeat | null): RepeatDraft {
  if (repeat === null) {
    return emptyRepeatDraft;
  }

  if (repeat.type === 'dates') {
    const dates = repeat.dates.join(', ');
    return { ...emptyRepeatDraft, preset: 'dates', dates, ifMissed: repeat.ifMissed };
  }

  return toRuleDraft(repeat);
}

function toRuleDraft({ rule, basis, ifMissed, ends }: RuleRepeat): RepeatDraft {
  const preset = toPreset(rule);
  const interval = String(rule.interval);
  const days = rule.frequency === 'weekly' ? rule.days : [];
  const on = rule.frequency === 'monthly' ? rule.on : null;
  const monthlyOn = on === null ? 'dueDay' : 'position';
  const position = on?.position ?? emptyRepeatDraft.position;
  const positionDay = on?.day ?? emptyRepeatDraft.positionDay;
  const { frequency } = rule;
  const endDate = ends.type === 'onDate' ? ends.date : '';
  const endRepeats = ends.type === 'afterRepeats' ? String(ends.repeats) : '';
  return {
    ...emptyRepeatDraft,
    preset,
    interval,
    frequency,
    days,
    monthlyOn,
    position,
    positionDay,
    basis,
    ifMissed,
    ends: ends.type,
    endDate,
    endRepeats,
  };
}

function toDraftDates(datesText: string): string[] {
  const dates = datesText
    .split(',')
    .map(date => date.trim())
    .filter(date => date !== '');
  return [...new Set(dates)].sort((first, second) => first.localeCompare(second));
}

function toDraftEnds({ ends, endDate, endRepeats }: RepeatDraft) {
  if (ends === 'onDate') {
    return { type: ends, date: endDate };
  }

  if (ends === 'afterRepeats') {
    const repeats = endRepeats === '' ? Number.NaN : Number(endRepeats);
    return { type: ends, repeats };
  }

  return { type: ends };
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
