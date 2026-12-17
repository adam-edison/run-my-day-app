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

export class DuplicateTargetClosedError extends Error {
  constructor() {
    super('The existing task is Done or Canceled.');
    this.name = 'DuplicateTargetClosedError';
  }
}

export class DuplicateTargetNotFoundError extends Error {
  constructor() {
    super('The existing task was deleted.');
    this.name = 'DuplicateTargetNotFoundError';
  }
}
