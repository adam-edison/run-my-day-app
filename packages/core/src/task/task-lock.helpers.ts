import type { TaskEdit } from './task-edit.domain';
import type { Task, TaskStatus } from './task.domain';

export function isTerminalStatus(status: TaskStatus): boolean {
  return status === 'done' || status === 'canceled';
}

export function isLockedStatus(status: TaskStatus): boolean {
  return isTerminalStatus(status) || status === 'archived';
}

export function isMovingBack(from: TaskStatus, to: TaskStatus): boolean {
  return from === 'done' && to !== 'done';
}

export function isLockedTaskEdited(saved: Task, edit: TaskEdit): boolean {
  return isLockedStatus(saved.status) && toEditedFields(saved) !== toEditedFields(edit);
}

function toEditedFields({ title, priority, notes, steps, due, repeat }: TaskEdit): string {
  const stepFields = steps.map(({ id, title: stepTitle, estimateSeconds, loopCount }) => ({
    id,
    title: stepTitle,
    estimateSeconds,
    loopCount,
  }));
  return JSON.stringify({ title, priority, notes, steps: stepFields, due, repeat });
}
