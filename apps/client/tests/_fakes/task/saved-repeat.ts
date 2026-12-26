import { keepCompletions, type Task, type UpdateTaskRequest } from '@run-my-day/core/task';

export function toSavedRepeat(
  { repeat: savedRepeat }: Task,
  { due, repeat, undoRepeatRemoval }: UpdateTaskRequest
): Task['repeat'] {
  if (due === null) {
    return null;
  }

  return undoRepeatRemoval === true ? repeat : keepCompletions(savedRepeat, repeat);
}
