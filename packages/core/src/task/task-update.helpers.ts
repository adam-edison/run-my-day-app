import { isEndCountBelowCompletions, keepCompletions } from './repeat-completions.helpers';
import type {
  TaskEdit,
  TaskEditRefusal,
  TaskUpdateMoment,
  TaskUpdateResult,
} from './task-edit.domain';
import { isLockedTaskEdited } from './task-lock.helpers';
import {
  isDoneStepChanged,
  keepLoopCounts,
  keepStepProgress,
  toLastCompletedAt,
  toStatusAfterSteps,
} from './task-progress.helpers';
import type { Task, UpdateTaskRequest } from './task.domain';

export function toTaskUpdate(
  before: Task,
  request: UpdateTaskRequest,
  { previousRepeat, now }: TaskUpdateMoment
): TaskUpdateResult {
  const { id, title, status, priority, notes, steps, due, repeat } = request;
  const keptFields = { priority: priority ?? before.priority, notes: notes ?? before.notes };
  const savedRepeat = due === null ? null : keepCompletions(previousRepeat, repeat);
  const stepEdits = keepLoopCounts(before.steps, steps);
  const edit = { title, ...keptFields, steps: stepEdits, due, repeat: savedRepeat };
  const [refusal] = findEditRefusals(before, edit);

  if (refusal !== undefined) {
    return { type: 'refused', refusal };
  }

  const requestedStatus = status ?? before.status;
  const savedSteps = keepStepProgress(before, stepEdits, requestedStatus);
  const savedStatus = toStatusAfterSteps(savedSteps, requestedStatus);
  const lastCompletedAt = toLastCompletedAt(before, savedStatus, now);
  const update = { ...edit, id, status: savedStatus, steps: savedSteps, lastCompletedAt };
  return { type: 'update', update };
}

function findEditRefusals(before: Task, edit: TaskEdit): TaskEditRefusal[] {
  const refusals: [boolean, TaskEditRefusal][] = [
    [isLockedTaskEdited(before, edit), 'taskLocked'],
    [isDoneStepChanged(before.steps, edit.steps), 'doneStepLocked'],
    [isEndCountBelowCompletions(edit.repeat), 'endCountBelowCompletions'],
  ];
  return refusals.flatMap(([isRefused, refusal]) => (isRefused ? [refusal] : []));
}
