import { isEndCountBelowCompletions, keepCompletions } from './repeat-completions.helpers';
import type { TaskEdit, TaskEditRefusal, TaskUpdateResult } from './task-edit.domain';
import { isLockedTaskEdited } from './task-lock.helpers';
import {
  isDoneStepChanged,
  keepLoopCounts,
  keepStepProgress,
  toStatusAfterSteps,
} from './task-progress.helpers';
import type { Task, UpdateTaskRequest } from './task.domain';

export function toTaskUpdate(before: Task, request: UpdateTaskRequest): TaskUpdateResult {
  const { id, title, status, priority, steps, due, repeat } = request;
  const savedPriority = priority ?? before.priority;
  const savedRepeat = due === null ? null : keepCompletions(before.repeat, repeat);
  const stepEdits = keepLoopCounts(before.steps, steps);
  const edit = { title, priority: savedPriority, steps: stepEdits, due, repeat: savedRepeat };
  const [refusal] = findEditRefusals(before, edit);

  if (refusal !== undefined) {
    return { type: 'refused', refusal };
  }

  const requestedStatus = status ?? before.status;
  const savedSteps = keepStepProgress(before, stepEdits, requestedStatus);
  const savedStatus = toStatusAfterSteps(savedSteps, requestedStatus);
  const update = { ...edit, id, status: savedStatus, steps: savedSteps };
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
