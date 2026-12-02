import type { Logger } from 'pino';

export class LoggerClient {
  private readonly logger: Logger;

  constructor({ logger }: { logger: Logger }) {
    this.logger = logger;
  }

  info(message: string): void {
    this.logger.info(message);
  }

  warn(message: string): void {
    this.logger.warn(message);
  }

  error(error: unknown, message: string): void {
    this.logger.error(error, message);
  }
}
