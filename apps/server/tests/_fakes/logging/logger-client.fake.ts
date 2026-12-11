import type { LogDetails, LoggerClientInterface } from '../../../src/logging/logging.domain';
import type { LoggedLine } from './logging.domain';

export class LoggerClientFake implements LoggerClientInterface {
  readonly lines: LoggedLine[] = [];

  debug(message: string, details: LogDetails = {}): void {
    this.lines.push({ level: 'debug', message, details });
  }

  info(message: string, details: LogDetails = {}): void {
    this.lines.push({ level: 'info', message, details });
  }

  warn(message: string, details: LogDetails = {}): void {
    this.lines.push({ level: 'warn', message, details });
  }

  error(error: unknown, message: string, details: LogDetails = {}): void {
    this.lines.push({ level: 'error', message, details: { error, ...details } });
  }
}
