import type { CompletionRecord, TaskCompletionState } from './task-edit.domain';
import type { TaskProgress } from './task-request.domain';
import type { TaskStatus } from './task.domain';

export function toCompletionRecord(
  { status: statusBefore, lastCompletedAt, completionCount, statusBeforeDone }: TaskCompletionState,
  status: TaskStatus,
  now: string
): CompletionRecord {
  const isCompleted = status === 'done' && statusBefore !== 'done';

  if (isCompleted) {
    const count = completionCount + 1;
    return { lastCompletedAt: now, completionCount: count, statusBeforeDone: statusBefore };
  }

  const keptStatus = isKeepingDone(status) ? statusBeforeDone : undefined;
  return { lastCompletedAt, completionCount, statusBeforeDone: keptStatus };
}

export function toRestoredRecord(
  before: TaskCompletionState,
  { status, lastCompletedAt, completionCount, statusBeforeDone }: Omit<TaskProgress, 'steps'>
): CompletionRecord {
  const savedStatus = statusBeforeDone ?? before.statusBeforeDone;
  return {
    lastCompletedAt,
    completionCount: completionCount ?? before.completionCount,
    statusBeforeDone: isKeepingDone(status) ? savedStatus : undefined,
  };
}

export function isKeepingDone(status: TaskStatus): boolean {
  return status === 'done' || status === 'archived';
}
