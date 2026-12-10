export class UnauthorizedError extends Error {
  constructor() {
    super('Unauthorized');
    this.name = 'UnauthorizedError';
  }
}

export function assertUnauthorizedError(error: unknown): asserts error is UnauthorizedError {
  if (error instanceof UnauthorizedError) {
    return;
  }

  throw error;
}
