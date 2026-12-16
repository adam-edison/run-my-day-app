export class ProjectNotFoundError extends Error {
  constructor() {
    super('Project not found');
    this.name = 'ProjectNotFoundError';
  }
}

export class ProjectTaskMissingError extends Error {
  constructor() {
    super('One of these tasks no longer exists. Load the project again.');
    this.name = 'ProjectTaskMissingError';
  }
}

export class ProjectTaskMovedError extends Error {
  constructor() {
    super('Another save moved one of these tasks. Load the project again.');
    this.name = 'ProjectTaskMovedError';
  }
}

export class RecurringProjectTaskError extends Error {
  constructor() {
    super('A recurring task cannot join a project. Remove its repeat first.');
    this.name = 'RecurringProjectTaskError';
  }
}
