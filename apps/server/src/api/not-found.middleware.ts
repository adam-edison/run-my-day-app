import type { Express, Request, Response } from 'express';

import { API_PATHS } from './api-paths';

const NOT_FOUND = 404;

export function addApiNotFound(app: Express): void {
  app.use(API_PATHS, respondWithNotFound);
}

function respondWithNotFound(_request: Request, response: Response): void {
  response.status(NOT_FOUND).json({ error: 'Not found' });
}
