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
  error(error: unknown, message: string, details?: LogDetails): void;
}

export interface LoggedError {
  type: string;
  summary: string;
  stack: string;
}

export function readErrorClass(error: unknown): string {
  if (!(error instanceof Error)) {
    return 'Error';
  }

  return error.constructor.name;
}

export function toErrorSummary(error: unknown): string {
  const errorClass = readErrorClass(error);
  const errorCode = readErrorCode(error);
  const parts = [errorClass, errorCode];
  return parts.filter(part => part !== '').join(' ');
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
