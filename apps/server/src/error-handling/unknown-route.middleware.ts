import type { Express, Request, Response } from 'express';

import { API_PATHS } from '../api/api.domain';

const NOT_FOUND = 404;

export class UnknownRouteMiddleware {
  register(app: Express): void {
    app.use(API_PATHS, (_request: Request, response: Response) =>
      this.respondWithNotFound(response)
    );
  }

  private respondWithNotFound(response: Response): void {
    response.status(NOT_FOUND).json({ error: 'Not found' });
  }
}
