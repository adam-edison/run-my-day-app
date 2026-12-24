import { GitHubError } from '../github/github.error';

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

export class ProgramTimeoutError extends HarnessError {
  constructor(
    programName: string,
    readonly seconds: number
  ) {
    super(`${programName} did not answer within ${seconds} seconds`);
    this.name = 'ProgramTimeoutError';
  }
}

export function describeHarnessError(error: unknown): string {
  if (!isExpectedError(error)) {
    throw error;
  }

  return error.message;
}

export function isExpectedError(error: unknown): error is HarnessError | GitHubError {
  return error instanceof HarnessError || error instanceof GitHubError;
}
