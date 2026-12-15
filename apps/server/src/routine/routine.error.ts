export class RoutineNotFoundError extends Error {
  constructor() {
    super('Routine not found');
    this.name = 'RoutineNotFoundError';
  }
}

export class RoutineTaskMissingError extends Error {
  constructor() {
    super('A task in this routine no longer exists.');
    this.name = 'RoutineTaskMissingError';
  }
}

export class RoutineTooLongError extends Error {
  constructor() {
    super('A routine can be at most 24 hours.');
    this.name = 'RoutineTooLongError';
  }
}
