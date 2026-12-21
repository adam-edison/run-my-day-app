import { findRoutinesTooLongWithTask } from '../routine/routine-nesting.helpers';
import type { Routine } from '../routine/routine.domain';
import { isTaskTooLong, toTaskEstimateSeconds } from '../task/task-estimate.helpers';
import type { TaskEdit } from '../task/task-edit.domain';
import type { Task } from '../task/task.domain';
import type { DeviceTaskSave } from './device-changes.domain';

export function findTaskLengthRefusals(
  before: Task,
  edit: TaskEdit,
  routines: Routine[]
): DeviceTaskSave[] {
  if (
    toTaskEstimateSeconds(edit.steps, edit.groups) <=
    toTaskEstimateSeconds(before.steps, before.groups)
  ) {
    return [];
  }

  if (isTaskTooLong(edit.steps, edit.groups)) {
    return [{ type: 'rejected', rejection: 'taskTooLong' }];
  }

  const routineNames = findRoutinesTooLongWithTask(routines, {
    id: before.id,
    groups: edit.groups,
    steps: edit.steps,
  });
  return routineNames.length === 0 ? [] : [{ type: 'routinesTooLong', routineNames }];
}
