import type { CompletionRecord, TaskCompletionState } from './task-edit.domain';
import type { TaskProgress } from './task-request.domain';
import type { TaskStatus } from './task.domain';

export function toCompletionRecord(
  { status: statusBefore, lastCompletedAt, statusBeforeDone, ...counts }: TaskCompletionState,
  status: TaskStatus,
  now: string
): CompletionRecord {
  const isCompleted = status === 'done' && statusBefore !== 'done';

  if (isCompleted) {
    const completionCount = counts.completionCount + 1;
    const statusBeforeDone = statusBefore;
    return { lastCompletedAt: now, completionCount, postponeCount: 0, statusBeforeDone };
  }

  const keptStatus = isKeepingDone(status) ? statusBeforeDone : undefined;
  const { completionCount, postponeCount } = counts;
  return { lastCompletedAt, completionCount, postponeCount, statusBeforeDone: keptStatus };
}

export function toRestoredRecord(
  before: TaskCompletionState,
  { status, lastCompletedAt, statusBeforeDone, ...counts }: Omit<TaskProgress, 'steps'>
): CompletionRecord {
  const savedStatus = statusBeforeDone ?? before.statusBeforeDone;
  return {
    lastCompletedAt,
    completionCount: counts.completionCount ?? before.completionCount,
    postponeCount: counts.postponeCount ?? before.postponeCount,
    statusBeforeDone: isKeepingDone(status) ? savedStatus : undefined,
  };
}

export function isKeepingDone(status: TaskStatus): boolean {
  return status === 'done' || status === 'archived';
}
