import express, { type Express } from 'express';

import type { ApiHandlerMiddleware } from './api/api-handler.middleware';
import type { AuthenticationHandlerMiddleware } from './authentication/authentication-handler.middleware';
import { TRUSTED_PROXY } from './client-address/client-address.domain';
import type { InternalErrorMiddleware } from './error-handling/internal-error.middleware';
import type { UnknownRouteMiddleware } from './error-handling/unknown-route.middleware';
import type { SentryClientInterface } from './monitoring/monitoring.domain';
import type { RateLimitMiddleware } from './rate-limit/rate-limit.middleware';
import type { RequestLoggingMiddleware } from './request-logging/request-logging.middleware';
import type { RequestScopeMiddleware } from './request-scope/request-scope.middleware';
import type { WebHostingMiddleware } from './web-hosting/web-hosting.middleware';

interface AppRouterInput {
  requestScopeMiddleware: RequestScopeMiddleware;
  requestLoggingMiddleware: RequestLoggingMiddleware;
  rateLimitMiddleware: RateLimitMiddleware;
  authenticationHandlerMiddleware: AuthenticationHandlerMiddleware;
  apiHandlerMiddleware: ApiHandlerMiddleware;
  unknownRouteMiddleware: UnknownRouteMiddleware;
  webHostingMiddleware: WebHostingMiddleware;
  sentryClient: SentryClientInterface;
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
    const {
      authenticationHandlerMiddleware,
      apiHandlerMiddleware,
      unknownRouteMiddleware,
      webHostingMiddleware,
    } = this.input;
    authenticationHandlerMiddleware.register(app);
    apiHandlerMiddleware.register(app);
    unknownRouteMiddleware.register(app);
    webHostingMiddleware.register(app);
  }

  private addErrorHandlers(app: Express): void {
    const { sentryClient, internalErrorMiddleware } = this.input;
    sentryClient.registerErrorHandler(app);
    internalErrorMiddleware.register(app);
  }
}
