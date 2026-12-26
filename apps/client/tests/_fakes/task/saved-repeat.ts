import { keepCompletions, type Task, type WholeTaskRequest } from '@run-my-day/core/task';

export function toSavedRepeat(
  { repeat: savedRepeat }: Task,
  { due, repeat, undoRepeatRemoval }: WholeTaskRequest
): Task['repeat'] {
  if (due === null) {
    return null;
  }

  return undoRepeatRemoval === true ? repeat : keepCompletions(savedRepeat, repeat);
}
