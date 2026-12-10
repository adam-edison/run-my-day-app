import express, { type Express, type Request, type Response } from 'express';

import type { AppContainer } from '../../../src/app.container';

export function createClosingApp(appContainer: AppContainer): Express {
  const { requestScopeMiddleware, requestLoggingMiddleware } = appContainer.cradle;
  const app = express();
  requestScopeMiddleware.register(app);
  requestLoggingMiddleware.register(app);
  app.get('/closed', closeWithoutAnswer);
  return app;
}

function closeWithoutAnswer(_request: Request, response: Response): void {
  response.destroy();
}
