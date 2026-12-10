import type { Express, NextFunction, Request, Response } from 'express';

import type { LoggerClientInterface } from '../logging/logging.domain';

const INTERNAL_SERVER_ERROR = 500;

export class InternalErrorMiddleware {
  private readonly loggerClient: LoggerClientInterface;

  constructor({ loggerClient }: { loggerClient: LoggerClientInterface }) {
    this.loggerClient = loggerClient;
  }

  register(app: Express): void {
    const respondWithInternalError = (
      error: unknown,
      _request: Request,
      response: Response,
      next: NextFunction
    ): void => this.respondWithInternalError(error, response, next);

    app.use(respondWithInternalError);
  }

  private respondWithInternalError(error: unknown, response: Response, next: NextFunction): void {
    this.loggerClient.error(error, 'Request failed');

    if (response.headersSent) {
      next(error);
      return;
    }

    response.status(INTERNAL_SERVER_ERROR).json({ error: 'Internal server error' });
  }
}
