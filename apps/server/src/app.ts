import { setupExpressErrorHandler } from '@sentry/node';
import express, { type Express } from 'express';

import { addApiNotFound } from './api/not-found.middleware';
import type { AppContainer } from './container';
import { TRUSTED_PROXY } from './request-scope/client-address';
import { addRequestScope } from './request-scope/request-scope.middleware';

export function createApp(container: AppContainer): Express {
  const app = express();
  app.set('trust proxy', TRUSTED_PROXY);

  addRequestMiddlewares(app, container);
  addRoutes(app, container);
  addErrorHandlers(app, container);

  return app;
}

function addRequestMiddlewares(app: Express, container: AppContainer): void {
  const { requestLoggingMiddleware, signedInUserMiddleware, rateLimitMiddleware } =
    container.cradle;

  addRequestScope(app, container);
  requestLoggingMiddleware.register(app);
  signedInUserMiddleware.register(app);
  rateLimitMiddleware.register(app);
}

function addRoutes(app: Express, container: AppContainer): void {
  const { authenticationController, apiHandlerMiddleware, webHostingMiddleware } = container.cradle;

  authenticationController.register(app);
  apiHandlerMiddleware.register(app);
  addApiNotFound(app);
  webHostingMiddleware.register(app);
}

function addErrorHandlers(app: Express, container: AppContainer): void {
  const { internalErrorMiddleware } = container.cradle;
  setupExpressErrorHandler(app);
  internalErrorMiddleware.register(app);
}
