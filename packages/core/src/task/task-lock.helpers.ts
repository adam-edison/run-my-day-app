import type { TaskEdit } from './task-edit.domain';
import type { Task, TaskStatus } from './task.domain';

export function isTerminalStatus(status: TaskStatus): boolean {
  return status === 'done' || status === 'canceled';
}

export function isLockedStatus(status: TaskStatus): boolean {
  return isTerminalStatus(status) || status === 'archived';
}

export function isLockedTaskEdited(saved: Task, edit: TaskEdit): boolean {
  return isLockedStatus(saved.status) && toEditedFields(saved) !== toEditedFields(edit);
}

function toEditedFields({ title, priority, notes, steps, due, repeat }: TaskEdit): string {
  const stepFields = steps.map(step => ({
    id: step.id,
    title: step.title,
    estimateSeconds: step.estimateSeconds,
    loopCount: step.loopCount,
    waitForDone: step.waitForDone,
  }));
  return JSON.stringify({ title, priority, notes, steps: stepFields, due, repeat });
}
