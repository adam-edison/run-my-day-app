import { routineTooLongMessage } from '@run-my-day/core/routine';

const FOREIGN_KEY_VIOLATION = '23503';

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
  constructor(message = routineTooLongMessage) {
    super(message);
    this.name = 'RoutineTooLongError';
  }
}

export class RoutineArchivedError extends Error {
  constructor() {
    super('An archived routine cannot be edited until it is restored.');
    this.name = 'RoutineArchivedError';
  }
}

export class RoutinesWithTaskTooLongError extends Error {
  readonly routineNames: string[];

  constructor(message: string, routineNames: string[]) {
    super(message);
    this.name = 'RoutinesWithTaskTooLongError';
    this.routineNames = routineNames;
  }
}

export function toMissingEntryError(error: unknown): never {
  const isForeignKeyViolation =
    error instanceof Error &&
    typeof error.cause === 'object' &&
    error.cause !== null &&
    'code' in error.cause &&
    error.cause.code === FOREIGN_KEY_VIOLATION;

  throw isForeignKeyViolation ? new RoutineEntryMissingError() : error;
}
