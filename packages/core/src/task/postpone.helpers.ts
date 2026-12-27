import { isAfter } from './next-occurrence.helpers';
import type { PostponeChange } from './task-request.domain';
import type { Task } from './task.domain';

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
  { due, postponeCount }: Pick<Task, 'due' | 'postponeCount'>,
  { dueDate, change }: { dueDate: string | undefined; change: PostponeChange }
): Task['postponeCount'] {
  const isMovedElsewhere = change === 1 && due?.date === dueDate;
  const isKept = change === undefined || isMovedElsewhere;
  return isKept ? postponeCount : Math.max(0, (postponeCount ?? 0) + change);
}
