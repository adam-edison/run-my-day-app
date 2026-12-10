import express, { type Express } from 'express';

import type { AppContainer } from '../../../src/app.container';

export function createFailingRouteApp(appContainer: AppContainer): Express {
  const { requestScopeMiddleware, internalErrorMiddleware } = appContainer.cradle;
  const app = express();
  requestScopeMiddleware.register(app);
  app.get('/failing', failWithSecretDetail);
  internalErrorMiddleware.register(app);
  return app;
}

function failWithSecretDetail(): never {
  throw new Error('Disk /var/secret-volume is full');
}
