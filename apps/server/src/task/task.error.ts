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
    super('A repeat must end after more times than the task has been done.');
    this.name = 'EndCountBelowCompletionsError';
  }
}
