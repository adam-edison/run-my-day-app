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
  { postponeCount }: Pick<Task, 'postponeCount'>,
  change: PostponeChange
): Task['postponeCount'] {
  return change === undefined ? postponeCount : Math.max(0, (postponeCount ?? 0) + change);
}
