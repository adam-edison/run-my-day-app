export class HarnessError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'HarnessError';
  }
}

export function describeHarnessError(error: unknown): string {
  if (!(error instanceof HarnessError)) {
    throw error;
  }

  return error.message;
}
