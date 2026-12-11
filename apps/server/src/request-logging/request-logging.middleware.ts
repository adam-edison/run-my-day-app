import type { Express, NextFunction, Request, Response } from 'express';

import type { ClockClientInterface } from '../clock/clock.domain';
import type { LogDetails, LoggerClientInterface } from '../logging/logging.domain';

interface RequestLoggingMiddlewareInput {
  clockClient: ClockClientInterface;
  loggerClient: LoggerClientInterface;
}

export class RequestLoggingMiddleware {
  private readonly clockClient: ClockClientInterface;
  private readonly loggerClient: LoggerClientInterface;

  constructor({ clockClient, loggerClient }: RequestLoggingMiddlewareInput) {
    this.clockClient = clockClient;
    this.loggerClient = loggerClient;
  }

  register(app: Express): void {
    app.use((request: Request, response: Response, next: NextFunction) =>
      this.logOnClose(request, response, next)
    );
  }

  private logOnClose(request: Request, response: Response, next: NextFunction): void {
    const startedAt = this.clockClient.now();
    response.once('close', () => this.logClosedRequest(request, response, startedAt));
    next();
  }

  private logClosedRequest(request: Request, response: Response, startedAt: Date): void {
    const details = this.readRequestDetails(request, response, startedAt);

    if (!response.writableFinished) {
      this.loggerClient.info('Request aborted', details);
      return;
    }

    this.loggerClient.info('Request completed', details);
  }

  private readRequestDetails(request: Request, response: Response, startedAt: Date): LogDetails {
    const closedAt = this.clockClient.now();
    const responseTime = closedAt.getTime() - startedAt.getTime();

    const loggedRequest = this.toLoggedRequest(request);
    const loggedResponse = { statusCode: response.statusCode };
    return { request: loggedRequest, response: loggedResponse, responseTime };
  }

  private toLoggedRequest(request: Request): { id: string; method: string; url: string } {
    const [urlWithoutQuery = ''] = request.originalUrl.split('?');
    return { id: request.scope.cradle.requestId, method: request.method, url: urlWithoutQuery };
  }
}
