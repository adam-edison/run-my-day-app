import type { Repeat } from './repeat.domain';

export function keepCompletions(saved: Repeat | null, edited: Repeat | null) {
  if (edited === null || edited.type === 'specificDates' || edited.ends.type !== 'afterCount') {
    return edited;
  }

  const completedCount = toCompletedCount(saved);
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
