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

export class StepNotFoundError extends Error {
  constructor() {
    super('Step not found');
    this.name = 'StepNotFoundError';
  }
}

export class DayAndTimeSettingsMissingError extends Error {
  constructor() {
    super('Save your day and time settings in Settings, then complete the task again.');
    this.name = 'DayAndTimeSettingsMissingError';
  }
}

export class RepeatNeedsDueError extends Error {
  constructor() {
    super('A recurring task needs a due date.');
    this.name = 'RepeatNeedsDueError';
  }
}

export class NoLaterOccurrenceError extends Error {
  constructor() {
    super('This repeat has no later date to skip to.');
    this.name = 'NoLaterOccurrenceError';
  }
}
