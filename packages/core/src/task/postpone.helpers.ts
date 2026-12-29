import { isSameValue } from '../change/item-changes.helpers';
import { isAfter } from './next-occurrence.helpers';
import type { PostponeChange } from './task-request.domain';
import type { Due, Task } from './task.domain';

export function isPostponement(
  before: { date: string } | null,
  after: { date: string } | null,
  today: string
): boolean {
  if (before === null || after === null) {
    return false;
  }

  return !isAfter(before.date, today) && isAfter(after.date, today);
}

export function toPostponeCount(
  { due: before, postponeCount }: Pick<Task, 'due' | 'postponeCount'>,
  { due: after, change }: { due: Due | null; change: PostponeChange }
): Task['postponeCount'] {
  const isMovedElsewhere = change === 1 && isSameDueDay(before, after);
  const isKept = change === undefined || isMovedElsewhere;
  return isKept ? postponeCount : Math.max(0, (postponeCount ?? 0) + change);
}

function isSameDueDay(before: Due | null, after: Due | null): boolean {
  const hasTimeZone = before?.timeZone !== undefined || after?.timeZone !== undefined;
  return hasTimeZone ? isSameValue(before, after) : before?.date === after?.date;
}
