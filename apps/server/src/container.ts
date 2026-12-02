import {
  type AwilixContainer,
  asClass,
  asFunction,
  asValue,
  createContainer,
  InjectionMode,
} from 'awilix';
import type { DestinationStream, Logger } from 'pino';

import { ApiHandlerMiddleware } from './api/api-handler.middleware';
import { ApiRouter } from './api/api.router';
import { InternalErrorMiddleware } from './api/internal-error.middleware';
import { RateLimitMiddleware } from './api/rate-limit.middleware';
import { AuthenticationController } from './authentication/authentication.controller';
import type {
  AuthenticationClientInterface,
  SignedInUser,
} from './authentication/authentication.domain';
import { BetterAuthClient } from './authentication/better-auth.client';
import { SignedInUserMiddleware } from './authentication/signed-in-user.middleware';
import { BackupMonitor } from './backup/backup-monitor';
import type { ServerConfig } from './config';
import { AuthDatabaseClient } from './database/auth-database.client';
import type { DatabaseClientInterface, DatabaseTransaction } from './database/database';
import { DatabaseClient } from './database/database.client';
import { HealthController } from './health/health.controller';
import { HealthService } from './health/health.service';
import { createLogger } from './logging/logger';
import { LoggerClient } from './logging/logger.client';
import { RequestLoggingMiddleware } from './request-logging/request-logging.middleware';
import { WebHostingMiddleware } from './web-hosting/web-hosting.middleware';

export interface AppServices {
  config: ServerConfig;
  logDestination: DestinationStream | undefined;
  logger: Logger;
  loggerClient: LoggerClient;
  backupMonitor: BackupMonitor;
  databaseClient: DatabaseClientInterface;
  authDatabaseClient: AuthDatabaseClient;
  authenticationClient: AuthenticationClientInterface;
  authenticationController: AuthenticationController;
  healthService: HealthService;
  apiRouter: ApiRouter;
  signedInUserMiddleware: SignedInUserMiddleware;
  rateLimitMiddleware: RateLimitMiddleware;
  requestLoggingMiddleware: RequestLoggingMiddleware;
  apiHandlerMiddleware: ApiHandlerMiddleware;
  webHostingMiddleware: WebHostingMiddleware;
  internalErrorMiddleware: InternalErrorMiddleware;
  requestId: string;
  signedInUser: SignedInUser;
  databaseTransaction: DatabaseTransaction;
  healthController: HealthController;
}

export type AppContainer = AwilixContainer<AppServices>;

export function createAppContainer(config: ServerConfig): AppContainer {
  const container = createContainer<AppServices>({
    injectionMode: InjectionMode.PROXY,
    strict: true,
  });

  addAppServices(container, config);
  addRequestServices(container);
  addMiddlewares(container);

  return container;
}

function addAppServices(container: AppContainer, config: ServerConfig): void {
  container.register({
    config: asValue(config),
    logDestination: asValue(undefined),
    logger: asFunction(createLogger).singleton(),
    loggerClient: asClass(LoggerClient).singleton(),
    backupMonitor: asClass(BackupMonitor).singleton(),
    databaseClient: asClass(DatabaseClient)
      .singleton()
      .disposer(databaseClient => databaseClient.close()),
    authDatabaseClient: asClass(AuthDatabaseClient)
      .singleton()
      .disposer(authDatabaseClient => authDatabaseClient.close()),
    authenticationClient: asClass(BetterAuthClient).singleton(),
    authenticationController: asClass(AuthenticationController).singleton(),
    healthService: asClass(HealthService).singleton(),
    apiRouter: asClass(ApiRouter).singleton(),
  });
}

function addRequestServices(container: AppContainer): void {
  container.register({
    healthController: asClass(HealthController).scoped(),
  });
}

function addMiddlewares(container: AppContainer): void {
  container.register({
    signedInUserMiddleware: asClass(SignedInUserMiddleware).singleton(),
    rateLimitMiddleware: asClass(RateLimitMiddleware).singleton(),
    requestLoggingMiddleware: asClass(RequestLoggingMiddleware).singleton(),
    apiHandlerMiddleware: asClass(ApiHandlerMiddleware).singleton(),
    webHostingMiddleware: asClass(WebHostingMiddleware).singleton(),
    internalErrorMiddleware: asClass(InternalErrorMiddleware).singleton(),
  });
}
