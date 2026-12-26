import express, { type Express } from 'express';

import type { ApiMiddleware } from './api/api.middleware';
import type { AuthenticationMiddleware } from './authentication/authentication.middleware';
import type { CalendarCallbackMiddleware } from './calendar/calendar-callback.middleware';
import type { CalendarNotificationMiddleware } from './calendar/calendar-notification.middleware';
import { TRUSTED_PROXY } from './client-address/client-address.domain';
import type { ContractVersionMiddleware } from './contract-version/contract-version.middleware';
import type { InternalErrorMiddleware } from './error-handling/internal-error.middleware';
import type { UnknownRouteMiddleware } from './error-handling/unknown-route.middleware';
import type { RateLimitMiddleware } from './rate-limit/rate-limit.middleware';
import type { RequestLoggingMiddleware } from './request-logging/request-logging.middleware';
import type { RequestScopeMiddleware } from './request-scope/request-scope.middleware';
import type { WebHostingMiddleware } from './web-hosting/web-hosting.middleware';

interface AppRouterInput {
  requestScopeMiddleware: RequestScopeMiddleware;
  contractVersionMiddleware: ContractVersionMiddleware;
  requestLoggingMiddleware: RequestLoggingMiddleware;
  rateLimitMiddleware: RateLimitMiddleware;
  authenticationMiddleware: AuthenticationMiddleware;
  calendarCallbackMiddleware: CalendarCallbackMiddleware;
  calendarNotificationMiddleware: CalendarNotificationMiddleware;
  apiMiddleware: ApiMiddleware;
  unknownRouteMiddleware: UnknownRouteMiddleware;
  webHostingMiddleware: WebHostingMiddleware;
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
    const {
      requestScopeMiddleware,
      contractVersionMiddleware,
      requestLoggingMiddleware,
      rateLimitMiddleware,
    } = this.input;
    requestScopeMiddleware.register(app);
    contractVersionMiddleware.register(app);
    requestLoggingMiddleware.register(app);
    rateLimitMiddleware.register(app);
  }

  private addRoutes(app: Express): void {
    const {
      authenticationMiddleware,
      calendarCallbackMiddleware,
      calendarNotificationMiddleware,
      apiMiddleware,
      unknownRouteMiddleware,
      webHostingMiddleware,
    } = this.input;

    authenticationMiddleware.register(app);
    calendarCallbackMiddleware.register(app);
    calendarNotificationMiddleware.register(app);
    apiMiddleware.register(app);
    unknownRouteMiddleware.register(app);
    webHostingMiddleware.register(app);
  }

  private addErrorHandlers(app: Express): void {
    const { internalErrorMiddleware } = this.input;
    internalErrorMiddleware.register(app);
  }
}
