export class RoutineNotFoundError extends Error {
  constructor() {
    super('Routine not found');
    this.name = 'RoutineNotFoundError';
  }
}

export class RoutineEntryMissingError extends Error {
  constructor() {
    super('A task or routine in this routine no longer exists.');
    this.name = 'RoutineEntryMissingError';
  }
}

export class RoutineContainsItselfError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'RoutineContainsItselfError';
  }
}
