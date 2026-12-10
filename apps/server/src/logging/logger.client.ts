import { type Logger, pino } from 'pino';
import pretty from 'pino-pretty';

import type { AppConfig } from '../app-config.domain';
import {
  type LogDestination,
  type LogDestinationInput,
  type LogDetails,
  type LoggerClientInterface,
  redactedLogPaths,
  toError,
  toLoggedError,
} from './logging.domain';

interface LoggerClientInput {
  config: Pick<AppConfig, 'log'>;
  logDestination: LogDestination;
}

export class LoggerClient implements LoggerClientInterface {
  private readonly logger: Logger;

  constructor({ config, logDestination }: LoggerClientInput) {
    const serializers = { error: toLoggedError };
    const redact = { paths: redactedLogPaths, remove: true };
    const options = { level: config.log.level, errorKey: 'error', serializers, redact };
    this.logger = pino(options, logDestination);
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

  error(error: unknown, message: string): void {
    this.logger.error({ error: toError(error) }, message);
  }
}
