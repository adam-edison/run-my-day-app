import { isLockedStatus } from '../task/task-lock.helpers';
import type { Task } from '../task/task.domain';
import type { LastTaskRun, SkippedTask, SkipReason } from './skipped-task.domain';

export const skipReasonTexts: Record<SkipReason, string> = {
  skipped: 'Skipped by you',
  viewTimeUp: "The view's time was up",
  blockEnded: 'The block ended',
};

export function listSkippedTasks(runs: LastTaskRun[]): SkippedTask[] {
  return runs.flatMap(({ taskId, skip }) => (skip === null ? [] : [{ taskId, ...skip }]));
}

export function toSkippedTaskMap(tasks: SkippedTask[]): ReadonlyMap<string, SkippedTask> {
  const pairs = tasks.map(task => [task.taskId, task] as const);
  return new Map(pairs);
}

export function listTaskSkips(
  { id, status, lastCompletedAt }: Pick<Task, 'id' | 'status' | 'lastCompletedAt'>,
  skippedTasks: ReadonlyMap<string, SkippedTask>
): SkippedTask[] {
  const skip = skippedTasks.get(id);

  if (skip === undefined || isLockedStatus(status)) {
    return [];
  }

  const isCompletedSince =
    lastCompletedAt !== null && Date.parse(lastCompletedAt) >= Date.parse(skip.skippedAt);
  return isCompletedSince ? [] : [skip];
}
