import {
  type AwilixContainer,
  asClass,
  asFunction,
  asValue,
  createContainer,
  InjectionMode,
} from 'awilix';

import { ApiHandlerMiddleware } from './api/api-handler.middleware';
import { ApiRouter } from './api/api.router';
import type { AppConfig } from './app-config.domain';
import { AppRouter } from './app.router';
import { ClockClient } from './clock/clock.client';
import type { ClockClientInterface } from './clock/clock.domain';
import { DatabaseClient } from './database/database.client';
import type { DatabaseClientInterface, DatabaseTransaction } from './database/database.domain';
import { DatabasePoolClient } from './database/database-pool.client';
import { InternalErrorMiddleware } from './error-handling/internal-error.middleware';
import { UnknownRouteMiddleware } from './error-handling/unknown-route.middleware';
import { HealthController } from './health/health.controller';
import type { HealthReaderInterface } from './health/health.domain';
import { HealthService } from './health/health.service';
import { createLogDestination, LoggerClient } from './logging/logger.client';
import type { LogDestination, LoggerClientInterface } from './logging/logging.domain';
import { SentryClient } from './monitoring/sentry.client';
import { RateLimitMiddleware } from './rate-limit/rate-limit.middleware';
import { RequestLoggingMiddleware } from './request-logging/request-logging.middleware';
import type { SignedInUser } from './request-scope/request-scope.domain';
import { RequestScopeMiddleware } from './request-scope/request-scope.middleware';
import { UserTransactionMiddleware } from './transactions/user-transaction.middleware';

interface AppServices {
  appContainer: AppContainer;
  config: AppConfig;
  logDestination: LogDestination;
  loggerClient: LoggerClientInterface;
  sentryClient: SentryClient;
  clockClient: ClockClientInterface;
  databasePoolClient: DatabasePoolClient;
  databaseClient: DatabaseClientInterface;
  healthService: HealthReaderInterface;
  apiRouter: ApiRouter;
  appRouter: AppRouter;
  requestScopeMiddleware: RequestScopeMiddleware;
  requestLoggingMiddleware: RequestLoggingMiddleware;
  rateLimitMiddleware: RateLimitMiddleware;
  apiHandlerMiddleware: ApiHandlerMiddleware;
  unknownRouteMiddleware: UnknownRouteMiddleware;
  internalErrorMiddleware: InternalErrorMiddleware;
  userTransactionMiddleware: UserTransactionMiddleware;
  requestId: string;
  signedInUser: SignedInUser;
  databaseTransaction: DatabaseTransaction;
  healthController: HealthReaderInterface;
}

type DefinedServices<Services extends Record<keyof Services, NonNullable<unknown>>> = Services;

export type AppContainer = AwilixContainer<DefinedServices<AppServices>>;

export type RequestScope = AwilixContainer<AppServices>;

export function createAppContainer(config: AppConfig): AppContainer {
  const container = createContainer<AppServices>({
    injectionMode: InjectionMode.PROXY,
    strict: true,
  });

  container.register({ appContainer: asValue(container), config: asValue(config) });
  addClients(container);
  addServices(container);
  addRequestServices(container);
  addMiddlewares(container);

  return container;
}

function addClients(container: AppContainer): void {
  container.register({
    logDestination: asFunction(createLogDestination).singleton(),
    loggerClient: asClass(LoggerClient).singleton(),
    sentryClient: asClass(SentryClient).singleton(),
    clockClient: asClass(ClockClient).singleton(),
    databasePoolClient: asClass(DatabasePoolClient).singleton(),
    databaseClient: asClass(DatabaseClient)
      .singleton()
      .disposer(databaseClient => databaseClient.close()),
  });
}

function addServices(container: AppContainer): void {
  container.register({
    healthService: asClass(HealthService).singleton(),
    apiRouter: asClass(ApiRouter).singleton(),
    appRouter: asClass(AppRouter).singleton(),
  });
}

function addRequestServices(container: AppContainer): void {
  container.register({
    healthController: asClass(HealthController).scoped(),
  });
}

function addMiddlewares(container: AppContainer): void {
  container.register({
    requestScopeMiddleware: asClass(RequestScopeMiddleware).singleton(),
    requestLoggingMiddleware: asClass(RequestLoggingMiddleware).singleton(),
    rateLimitMiddleware: asClass(RateLimitMiddleware).singleton(),
    apiHandlerMiddleware: asClass(ApiHandlerMiddleware).singleton(),
    unknownRouteMiddleware: asClass(UnknownRouteMiddleware).singleton(),
    internalErrorMiddleware: asClass(InternalErrorMiddleware).singleton(),
    userTransactionMiddleware: asClass(UserTransactionMiddleware).singleton(),
  });
}
