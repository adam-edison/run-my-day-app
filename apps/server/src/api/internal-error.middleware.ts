import type { Express, NextFunction, Request, Response } from 'express';

import type { LoggerClient } from '../logging/logger.client';

const INTERNAL_SERVER_ERROR = 500;

export class InternalErrorMiddleware {
  private readonly loggerClient: LoggerClient;

  constructor({ loggerClient }: { loggerClient: LoggerClient }) {
    this.loggerClient = loggerClient;
  }

  register(app: Express): void {
    const respondWithInternalError = (
      error: unknown,
      _request: Request,
      response: Response,
      _next: NextFunction
    ): void => this.respondWithInternalError(error, response);

    app.use(respondWithInternalError);
  }

  respondWithInternalError(error: unknown, response: Response): void {
    this.loggerClient.error(error, 'Request failed');
    response.status(INTERNAL_SERVER_ERROR).json({ error: 'Internal server error' });
  }
}
