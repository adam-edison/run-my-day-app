import {
  isDoneStepChanged,
  isEndCountBelowCompletions,
  isLockedTaskEdited,
  isTaskTooLong,
  type Task,
  toTaskEstimateSeconds,
  type TaskEdit,
} from '@run-my-day/core/task';

import type { RoutineServiceInterface } from '../routine/routine.domain';
import type { TaskEditRefusalServiceInput, TaskEditRefusalServiceInterface } from './task.domain';
import {
  DoneStepChangedError,
  EndCountBelowCompletionsError,
  TaskLockedError,
  TaskTooLongError,
} from './task.error';

export class TaskEditRefusalService implements TaskEditRefusalServiceInterface {
  private readonly routineService: RoutineServiceInterface;

  constructor({ routineService }: TaskEditRefusalServiceInput) {
    this.routineService = routineService;
  }

  async refuseEdit(before: Task, edit: TaskEdit): Promise<void> {
    if (isLockedTaskEdited(before, edit)) {
      throw new TaskLockedError();
    }

    if (isDoneStepChanged(before.steps, edit.steps)) {
      throw new DoneStepChangedError();
    }

    if (isEndCountBelowCompletions(edit.repeat)) {
      throw new EndCountBelowCompletionsError();
    }

    if (toTaskEstimateSeconds(edit.steps) <= toTaskEstimateSeconds(before.steps)) {
      return;
    }

    if (isTaskTooLong(edit.steps)) {
      throw new TaskTooLongError();
    }

    await this.routineService.refuseTooLongRoutinesWithTask({ id: before.id, steps: edit.steps });
  }
}
