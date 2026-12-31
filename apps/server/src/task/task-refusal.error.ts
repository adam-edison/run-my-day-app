import {
  endBeforeDueMessage,
  type NextDateRefusal,
  type StepDoneRefusal,
} from '@run-my-day/core/task';

import {
  InvalidTaskSaveError,
  StepAlreadyDoneError,
  StepNotFoundError,
  TaskLockedError,
} from './task.error';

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
