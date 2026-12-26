import type { Task } from './task.domain';
import type { ChosenTaskStatus } from './task-request.domain';
import type { UpdateTaskRequest } from './task-request.domain';

export function toStatusRequest({ id }: Task, status: ChosenTaskStatus): UpdateTaskRequest {
  return { id, status, editEventId: null };
}
