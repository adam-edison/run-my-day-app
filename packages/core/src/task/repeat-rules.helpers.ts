import type { TaskStatus } from './task.domain';

export function isRepeatKept(task: { hasDueDate: boolean; status: TaskStatus }): boolean {
  return task.hasDueDate && task.status !== 'canceled';
}
