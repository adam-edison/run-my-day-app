import type { Repeat } from './repeat.domain';
import { toSortedJson } from './sorted-json.helpers';

export function keepCompletions(saved: Repeat | null, edited: Repeat | null) {
  if (edited === null || edited.type === 'specificDates' || edited.ends.type !== 'afterCount') {
    return edited;
  }

  const isSamePattern = saved !== null && toPatternKey(saved) === toPatternKey(edited);
  const completedCount = isSamePattern ? toCompletedCount(saved) : 0;
  return { ...edited, ends: { ...edited.ends, completedCount } };
}

export function isEndCountBelowCompletions(repeat: Repeat | null): boolean {
  if (repeat === null || repeat.type === 'specificDates' || repeat.ends.type !== 'afterCount') {
    return false;
  }

  return repeat.ends.count <= repeat.ends.completedCount;
}

export function toCompletedCount(repeat: Repeat | null): number {
  if (repeat === null || repeat.type === 'specificDates' || repeat.ends.type !== 'afterCount') {
    return 0;
  }

  return repeat.ends.completedCount;
}

function toPatternKey(repeat: Repeat): string {
  const pattern = { ...repeat, ends: undefined };
  return toSortedJson(pattern);
}
