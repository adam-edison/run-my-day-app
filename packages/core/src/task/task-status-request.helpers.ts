import type { Task } from './task.domain';
import type { ChosenTaskStatus } from './task-request.domain';
import type { UpdateTaskRequest } from './task-request.domain';

export function toStatusRequest(task: Task, status: ChosenTaskStatus): UpdateTaskRequest {
  const steps = task.steps.map(({ id, title, estimateSeconds, loopCount, groupId }) => ({
    id,
    title,
    estimateSeconds,
    loopCount,
    groupId,
  }));
  const groups = task.groups.map(({ id, name, loopCount }) => ({ id, name, loopCount }));
  const { id, title, priority, notes, due, repeat } = task;
  return { id, title, status, priority, notes, groups, steps, due, repeat, editEventId: null };
}
