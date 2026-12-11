import { type Logger, pino } from 'pino';
import pretty from 'pino-pretty';

import type { AppConfig } from '../app-config.domain';
import {
  type LogDestination,
  type LogDestinationInput,
  type LogDetails,
  type LoggedError,
  type LoggerClientInterface,
  readErrorClass,
  toErrorSummary,
} from './logging.domain';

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

const redactedLogPaths = [...headerPaths, ...fieldPaths];

interface LoggerClientInput {
  config: Pick<AppConfig, 'log'>;
  logDestination: LogDestination;
}

export class LoggerClient implements LoggerClientInterface {
  private readonly logger: Logger;

  constructor({ config, logDestination }: LoggerClientInput) {
    this.logger = pino(
      {
        level: config.log.level,
        errorKey: 'error',
        serializers: { error: this.#toLoggedError.bind(this) },
        redact: { paths: redactedLogPaths, remove: true },
      },
      logDestination
    );
  }

  static createDestination({ config }: LogDestinationInput): LogDestination {
    if (config.log.format === 'pretty') {
      return pretty();
    }

    const stdout = 1;
    return pino.destination(stdout);
  }

  debug(message: string, details: LogDetails = {}): void {
    this.logger.debug(details, message);
  }

  info(message: string, details: LogDetails = {}): void {
    this.logger.info(details, message);
  }

  warn(message: string, details: LogDetails = {}): void {
    this.logger.warn(details, message);
  }

  error(error: unknown, message: string, details: LogDetails = {}): void {
    const loggedError = this.#toError(error);
    this.logger.error({ error: loggedError, ...details }, message);
  }

  #toError(thrownValue: unknown): Error {
    if (thrownValue instanceof Error) {
      return thrownValue;
    }

    return new Error('A value that is not an Error was thrown');
  }

  #toLoggedError(error: Error): LoggedError {
    const type = readErrorClass(error);
    const summary = toErrorSummary(error);

    const stackFrames = this.#readStackFrames(error);
    const stack = [summary, ...stackFrames].join('\n');
    return { type, summary, stack };
  }

  #readStackFrames(error: Error): string[] {
    const stackLines = (error.stack ?? '').split('\n');
    return stackLines.filter(line => line.trimStart().startsWith('at '));
  }
}

function toFieldPaths(fieldName: string): string[] {
  return [fieldName, `*.${fieldName}`];
}
