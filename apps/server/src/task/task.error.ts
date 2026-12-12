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
