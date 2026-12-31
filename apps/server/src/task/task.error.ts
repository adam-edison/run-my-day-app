import {
  endBeforeDueMessage,
  type NextDateRefusal,
  type StepDoneRefusal,
} from '@run-my-day/core/task';
import { taskTooLongMessage } from '@run-my-day/core/task';

import type { TaskSaveIssue } from './task.domain';

export class InvalidTaskSaveError extends Error {
  readonly issues: TaskSaveIssue[];

  constructor(issues: TaskSaveIssue[]) {
    super('The saved task does not fit this change.');
    this.name = 'InvalidTaskSaveError';
    this.issues = issues;
  }
}

export class CompletionUndoOutdatedError extends Error {
  constructor() {
    super('The task changed after this completion, so it cannot be undone.');
    this.name = 'CompletionUndoOutdatedError';
  }
}

export class TaskNotFoundError extends Error {
  constructor() {
    super('Task not found');
    this.name = 'TaskNotFoundError';
  }
}

export class DoneStepChangedError extends Error {
  constructor() {
    super('A done step cannot be changed or deleted.');
    this.name = 'DoneStepChangedError';
  }
}

export class TaskLockedError extends Error {
  constructor() {
    super('A Done or Canceled task cannot be edited, except its status.');
    this.name = 'TaskLockedError';
  }
}

export class StepNotFoundError extends Error {
  constructor() {
    super('Step not found');
    this.name = 'StepNotFoundError';
  }
}

export class EndCountBelowCompletionsError extends Error {
  constructor() {
    super('The number of times must be more than the completions so far.');
    this.name = 'EndCountBelowCompletionsError';
  }
}

export class StepAlreadyDoneError extends Error {
  constructor() {
    super('This step is already done.');
    this.name = 'StepAlreadyDoneError';
  }
}

export class TaskTooLongError extends Error {
  constructor() {
    super(taskTooLongMessage);
    this.name = 'TaskTooLongError';
  }
}

export function toNextDateError(refusal: NextDateRefusal): Error {
  if (refusal === 'taskLocked') {
    return new TaskLockedError();
  }

  return new InvalidTaskSaveError([{ message: endBeforeDueMessage, path: ['due', 'date'] }]);
}

export function toStepDoneError(refusal: StepDoneRefusal): Error {
  if (refusal === 'notFound') {
    return new StepNotFoundError();
  }

  return refusal === 'taskLocked' ? new TaskLockedError() : new StepAlreadyDoneError();
}
