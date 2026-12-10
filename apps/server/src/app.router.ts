import express, { type Express } from 'express';

import type { ApiHandlerMiddleware } from './api/api-handler.middleware';
import type { InternalErrorMiddleware } from './error-handling/internal-error.middleware';
import type { UnknownRouteMiddleware } from './error-handling/unknown-route.middleware';
import type { SentryClient } from './monitoring/sentry.client';
import type { RateLimitMiddleware } from './rate-limit/rate-limit.middleware';
import type { RequestLoggingMiddleware } from './request-logging/request-logging.middleware';
import { TRUSTED_PROXY } from './request-scope/request-scope.domain';
import type { RequestScopeMiddleware } from './request-scope/request-scope.middleware';

interface AppRouterInput {
  requestScopeMiddleware: RequestScopeMiddleware;
  requestLoggingMiddleware: RequestLoggingMiddleware;
  rateLimitMiddleware: RateLimitMiddleware;
  apiHandlerMiddleware: ApiHandlerMiddleware;
  unknownRouteMiddleware: UnknownRouteMiddleware;
  sentryClient: SentryClient;
  internalErrorMiddleware: InternalErrorMiddleware;
}

export class AppRouter {
  private readonly input: AppRouterInput;

  constructor(input: AppRouterInput) {
    this.input = input;
  }

  createApp(): Express {
    const app = express();
    app.set('trust proxy', TRUSTED_PROXY);
    this.addRequestMiddlewares(app);
    this.addRoutes(app);
    this.addErrorHandlers(app);
    return app;
  }

  private addRequestMiddlewares(app: Express): void {
    const { requestScopeMiddleware, requestLoggingMiddleware, rateLimitMiddleware } = this.input;
    requestScopeMiddleware.register(app);
    requestLoggingMiddleware.register(app);
    rateLimitMiddleware.register(app);
  }

  private addRoutes(app: Express): void {
    const { apiHandlerMiddleware, unknownRouteMiddleware } = this.input;
    apiHandlerMiddleware.register(app);
    unknownRouteMiddleware.register(app);
  }

  private addErrorHandlers(app: Express): void {
    const { sentryClient, internalErrorMiddleware } = this.input;
    sentryClient.registerErrorHandler(app);
    internalErrorMiddleware.register(app);
  }
}
