import type { AppConfig } from '../app-config.domain';

export interface LogDestinationInput {
  config: Pick<AppConfig, 'log'>;
}

export interface LogDestination {
  write(line: string): void;
}

export type LogDetails = Readonly<Record<string, unknown>>;

export interface LoggerClientInterface {
  debug(message: string, details?: LogDetails): void;
  info(message: string, details?: LogDetails): void;
  warn(message: string, details?: LogDetails): void;
  error(error: unknown, message: string): void;
}

export interface LoggedError {
  type: string;
  summary: string;
  stack: string;
}

const secretFieldNames = [
  'authorization',
  'cookie',
  'password',
  'token',
  'sessionToken',
  'accessToken',
  'refreshToken',
  'idToken',
];

const headerPaths = [
  'request.headers.authorization',
  'request.headers.cookie',
  'response.headers["set-cookie"]',
];

const fieldPaths = secretFieldNames.flatMap(toFieldPaths);

export const redactedLogPaths = [...headerPaths, ...fieldPaths];

export function toErrorSummary(error: unknown): string {
  const errorClass = readErrorClass(error);
  const errorCode = readErrorCode(error);
  const parts = [errorClass, errorCode];
  return parts.filter(part => part !== '').join(' ');
}

export function toError(thrownValue: unknown): Error {
  if (thrownValue instanceof Error) {
    return thrownValue;
  }

  return new Error('A value that is not an Error was thrown');
}

export function toLoggedError(error: Error): LoggedError {
  const type = readErrorClass(error);
  const summary = toErrorSummary(error);
  const stackFrames = readStackFrames(error);
  const stack = [summary, ...stackFrames].join('\n');
  return { type, summary, stack };
}

function toFieldPaths(fieldName: string): string[] {
  return [fieldName, `*.${fieldName}`];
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
