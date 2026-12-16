export class RoutineNotFoundError extends Error {
  constructor() {
    super('Routine not found');
    this.name = 'RoutineNotFoundError';
  }
}

export class RoutineEntryMissingError extends Error {
  constructor() {
    super('An entry names a task or a routine that does not exist.');
    this.name = 'RoutineEntryMissingError';
  }
}

export class RoutineContainsItselfError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'RoutineContainsItselfError';
  }
}

export class RoutineTooDeepError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'RoutineTooDeepError';
  }
}

export class RoutineTooLongError extends Error {
  constructor(message = 'A routine can be at most 24 hours.') {
    super(message);
    this.name = 'RoutineTooLongError';
  }
}
