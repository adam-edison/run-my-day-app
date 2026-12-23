export class HarnessError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'HarnessError';
  }
}

export class ProgramError extends HarnessError {
  constructor(
    programName: string,
    readonly reason: string,
    readonly exitCode: number | undefined
  ) {
    super(`${programName} failed: ${reason}`);
    this.name = 'ProgramError';
  }
}

export function describeHarnessError(error: unknown): string {
  if (!(error instanceof HarnessError)) {
    throw error;
  }

  return error.message;
}
