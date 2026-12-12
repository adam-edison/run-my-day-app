export class TaskNotFoundError extends Error {
  constructor() {
    super('Task not found');
    this.name = 'TaskNotFoundError';
  }
}

export class StepNotFoundError extends Error {
  constructor() {
    super('Step not found');
    this.name = 'StepNotFoundError';
  }
}

export class DoneByHandError extends Error {
  constructor() {
    super('A task becomes Done only through its steps.');
    this.name = 'DoneByHandError';
  }
}

export class StepIdsNotValidError extends Error {
  constructor() {
    super('Each step ID must belong to this task and appear once.');
    this.name = 'StepIdsNotValidError';
  }
}

export class DayAndTimeSettingsMissingError extends Error {
  constructor() {
    super('Save your day and time settings in Settings, then complete the task again.');
    this.name = 'DayAndTimeSettingsMissingError';
  }
}
