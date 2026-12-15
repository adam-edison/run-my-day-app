import type { Repeat } from './repeat.domain';

export function keepCompletions(saved: Repeat | null, edited: Repeat | null) {
  if (edited === null || edited.type === 'specificDates' || edited.ends.type !== 'afterCount') {
    return edited;
  }

  const isSamePattern = saved !== null && toPatternKey(saved) === toPatternKey(edited);
  const completedCount = isSamePattern ? toCompletedCount(saved) : 0;
  return { ...edited, ends: { ...edited.ends, completedCount } };
}

export function toCompletedCount(repeat: Repeat | null): number {
  if (repeat === null || repeat.type === 'specificDates' || repeat.ends.type !== 'afterCount') {
    return 0;
  }

  return repeat.ends.completedCount;
}

function toPatternKey(repeat: Repeat): string {
  if (repeat.type === 'dueDates') {
    return JSON.stringify(['dueDates', toSortedEntries(repeat.rule)]);
  }

  if (repeat.type === 'completionDate') {
    return JSON.stringify(['completionDate', repeat.interval, repeat.unit]);
  }

  return JSON.stringify(['specificDates', repeat.dates]);
}

function toSortedEntries(value: object): unknown[] {
  return Object.entries(value)
    .sort(([first], [second]) => first.localeCompare(second))
    .map(([key, entry]) => [key, isObject(entry) ? toSortedEntries(entry) : entry]);
}

function isObject(value: unknown): value is object {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
