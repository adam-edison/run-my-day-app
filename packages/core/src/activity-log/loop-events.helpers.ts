import { toFinishedLoopTotal, toLoopTotal } from '../task/step-loops.helpers';
import type { RoundCounts } from '../task/step-loops.domain';
import type { Step } from '../task/task.domain';
import type { NewActivityEvent } from './activity-log.domain';

export function toLoopEndedEvents(
  before: Step,
  after: Step,
  { counts, occurredAt }: { counts: RoundCounts; occurredAt: string }
): NewActivityEvent[] {
  const loopTotal = toLoopTotal(before, counts);
  const finishedBefore = toFinishedLoopTotal(before, counts);
  const endedCount = toFinishedLoopTotal(after, counts) - finishedBefore;

  const addedSeconds = (after.timeSpentSeconds ?? 0) - (before.timeSpentSeconds ?? 0);
  const addedTime = addedSeconds > 0 ? addedSeconds : null;

  if (loopTotal === 1 || endedCount <= 0) {
    return [];
  }

  return Array.from({ length: endedCount }, (_, index) => {
    const isLast = index === endedCount - 1;
    const isStatusChanged = isLast && before.status !== after.status;
    const old = finishedBefore + index;
    return {
      occurredAt,
      itemType: 'step' as const,
      itemId: after.id,
      eventType: 'loopEnded' as const,
      changes: {
        finishedLoops: { old, new: old + 1 },
        loopTotal,
        timeSpentSeconds: endedCount === 1 ? addedTime : before.estimateSeconds,
        ...(isStatusChanged ? { status: { old: before.status, new: after.status } } : {}),
      },
    };
  });
}
