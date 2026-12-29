import type { DayAndTimeVersion } from '../day-and-time/day-and-time.domain';
import { toDueHere } from './due-zone.helpers';
import { isAfter } from './next-occurrence.helpers';
import type { PostponeChange } from './task-request.domain';
import type { CompletionMoment, Due, Task } from './task.domain';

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
  { change, isDayChanged }: { change: PostponeChange; isDayChanged: boolean }
): Task['postponeCount'] {
  const isMovedElsewhere = change === 1 && !isDayChanged;
  const isKept = change === undefined || isMovedElsewhere;
  return isKept ? postponeCount : Math.max(0, (postponeCount ?? 0) + change);
}

export function isDueDayChanged(
  before: Due | null,
  after: Due | null,
  { history, now }: { history: DayAndTimeVersion[]; now: string }
): boolean {
  const [first, ...later] = history;

  if (first === undefined || before === null || after === null) {
    return before?.date !== after?.date;
  }

  const moment: CompletionMoment = { history: [first, ...later], now };
  return toDueHere(before, moment).date !== toDueHere(after, moment).date;
}
