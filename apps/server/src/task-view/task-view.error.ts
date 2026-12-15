export class TaskViewNotFoundError extends Error {
  constructor() {
    super('Task view not found');
    this.name = 'TaskViewNotFoundError';
  }
}
