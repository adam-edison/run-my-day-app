import {
  isDoneStepChanged,
  isEndCountBelowCompletions,
  isLockedTaskEdited,
  isTaskTooLong,
  type Task,
  toTaskEstimateSeconds,
  type TaskEdit,
} from '@run-my-day/core/task';

import type { TaskEditRefusalServiceInterface } from './task.domain';
import {
  DoneStepChangedError,
  EndCountBelowCompletionsError,
  TaskLockedError,
  TaskTooLongError,
} from './task.error';

export class TaskEditRefusalService implements TaskEditRefusalServiceInterface {
  refuseEdit(before: Task, edit: TaskEdit): void {
    if (isLockedTaskEdited(before, edit)) {
      throw new TaskLockedError();
    }

    if (isDoneStepChanged(before.steps, edit.steps)) {
      throw new DoneStepChangedError();
    }

    if (isEndCountBelowCompletions(edit.repeat)) {
      throw new EndCountBelowCompletionsError();
    }

    if (
      toTaskEstimateSeconds(edit.steps, edit.groups) <=
      toTaskEstimateSeconds(before.steps, before.groups)
    ) {
      return;
    }

    if (isTaskTooLong(edit.steps, edit.groups)) {
      throw new TaskTooLongError();
    }
  }
}
