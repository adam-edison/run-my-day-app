export interface LoggedError {
  type: string;
  summary: string;
  stack: string;
}

export function toErrorSummary(error: unknown): string {
  const errorClass = readErrorClass(error);
  const errorCode = readErrorCode(error);
  const parts = [errorClass, errorCode];
  return parts.filter(part => part !== '').join(' ');
}

export function toLoggedError(error: Error): LoggedError {
  const type = readErrorClass(error);
  const summary = toErrorSummary(error);
  const stackFrames = readStackFrames(error);
  const stack = [summary, ...stackFrames].join('\n');
  return { type, summary, stack };
}

function readStackFrames(error: Error): string[] {
  const stackLines = (error.stack ?? '').split('\n');
  return stackLines.filter(line => line.trimStart().startsWith('at '));
}

function readErrorClass(error: unknown): string {
  if (!(error instanceof Error)) {
    return 'Error';
  }

  return error.constructor.name;
}

function readErrorCode(error: unknown): string {
  if (!(error instanceof Error)) {
    return '';
  }

  const { code } = error as { code?: unknown };

  if (typeof code !== 'string') {
    return '';
  }

  return code;
}
