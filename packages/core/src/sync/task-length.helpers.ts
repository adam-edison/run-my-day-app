import { isTaskTooLong, toTaskEstimateSeconds } from '../task/task-estimate.helpers';
import type { TaskEdit } from '../task/task-edit.domain';
import type { Task } from '../task/task.domain';
import type { DeviceTaskChange } from './device-changes.domain';

export function findTaskLengthRefusals(before: Task, edit: TaskEdit): DeviceTaskChange[] {
  if (
    toTaskEstimateSeconds(edit.steps, edit.groups) <=
    toTaskEstimateSeconds(before.steps, before.groups)
  ) {
    return [];
  }

  return isTaskTooLong(edit.steps, edit.groups)
    ? [{ type: 'rejected', rejection: 'taskTooLong' }]
    : [];
}
