export class RoutineNotFoundError extends Error {
  constructor() {
    super('Routine not found');
    this.name = 'RoutineNotFoundError';
  }
}

export class RoutineTaskMissingError extends Error {
  constructor() {
    super('An entry names a task that does not exist.');
    this.name = 'RoutineTaskMissingError';
  }
}

export class RoutineTooLongError extends Error {
  constructor() {
    super('A routine can be at most 24 hours.');
    this.name = 'RoutineTooLongError';
  }
}
