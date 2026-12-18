import type { ChosenTaskStatus, Task, UpdateTaskRequest } from './task.domain';

export function toStatusRequest(task: Task, status: ChosenTaskStatus): UpdateTaskRequest {
  const steps = task.steps.map(({ id, title, estimateSeconds, loopCount }) => ({
    id,
    title,
    estimateSeconds,
    loopCount,
  }));
  const { id, title, priority, notes, due, repeat } = task;
  return { id, title, status, priority, notes, steps, due, repeat, editEventId: null };
}
