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

export class GroupingError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'GroupingError';
  }
}
