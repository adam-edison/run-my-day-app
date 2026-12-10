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
import { BackupMonitorService } from './backup/backup-monitor.service';
import { BackupStatusRepository } from './backup/backup-status.repository';
import { AuthenticationHandlerMiddleware } from './authentication/authentication-handler.middleware';
import type {
  AuthenticationClientInterface,
  SignedInUser,
} from './authentication/authentication.domain';
import { BetterAuthClient } from './authentication/better-auth.client';
import { SignedInUserMiddleware } from './authentication/signed-in-user.middleware';
import { ClientAddressClient } from './client-address/client-address.client';
import type { ClientAddressClientInterface } from './client-address/client-address.domain';
import { ClockClient } from './clock/clock.client';
import type { ClockClientInterface } from './clock/clock.domain';
import { AuthDatabaseClient } from './database/auth-database.client';
import { DatabaseClient } from './database/database.client';
import type {
  AuthDatabaseClientInterface,
  DatabaseClientInterface,
  DatabaseTransaction,
} from './database/database.domain';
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
import { RequestScopeMiddleware } from './request-scope/request-scope.middleware';
import { TaskController } from './task/task.controller';
import type { TaskRepositoryInterface, TaskServiceInterface } from './task/task.domain';
import { TaskRepository } from './task/task.repository';
import { TaskService } from './task/task.service';
import { UserTransactionMiddleware } from './transactions/user-transaction.middleware';
import { WebHostingMiddleware } from './web-hosting/web-hosting.middleware';

interface AppServices {
  appContainer: AppContainer;
  config: AppConfig;
  logDestination: LogDestination;
  loggerClient: LoggerClientInterface;
  sentryClient: SentryClient;
  clientAddressClient: ClientAddressClientInterface;
  clockClient: ClockClientInterface;
  databasePoolClient: DatabasePoolClient;
  databaseClient: DatabaseClientInterface;
  authDatabaseClient: AuthDatabaseClientInterface;
  authenticationClient: AuthenticationClientInterface;
  backupStatusRepository: BackupStatusRepository;
  backupMonitorService: BackupMonitorService;
  healthService: HealthReaderInterface;
  apiRouter: ApiRouter;
  appRouter: AppRouter;
  requestScopeMiddleware: RequestScopeMiddleware;
  signedInUserMiddleware: SignedInUserMiddleware;
  authenticationHandlerMiddleware: AuthenticationHandlerMiddleware;
  requestLoggingMiddleware: RequestLoggingMiddleware;
  rateLimitMiddleware: RateLimitMiddleware;
  apiHandlerMiddleware: ApiHandlerMiddleware;
  unknownRouteMiddleware: UnknownRouteMiddleware;
  webHostingMiddleware: WebHostingMiddleware;
  internalErrorMiddleware: InternalErrorMiddleware;
  userTransactionMiddleware: UserTransactionMiddleware;
  requestId: string;
  signedInUser: SignedInUser;
  databaseTransaction: DatabaseTransaction;
  healthController: HealthReaderInterface;
  taskController: TaskServiceInterface;
  taskService: TaskServiceInterface;
  taskRepository: TaskRepositoryInterface;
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
    clientAddressClient: asClass(ClientAddressClient).singleton(),
    clockClient: asClass(ClockClient).singleton(),
    databasePoolClient: asClass(DatabasePoolClient).singleton(),
    databaseClient: asClass(DatabaseClient)
      .singleton()
      .disposer(databaseClient => databaseClient.close()),
    authDatabaseClient: asClass(AuthDatabaseClient)
      .singleton()
      .disposer(authDatabaseClient => authDatabaseClient.close()),
    authenticationClient: asClass(BetterAuthClient).singleton(),
  });
}

function addServices(container: AppContainer): void {
  container.register({
    backupStatusRepository: asClass(BackupStatusRepository).singleton(),
    backupMonitorService: asClass(BackupMonitorService).singleton(),
    healthService: asClass(HealthService).singleton(),
    apiRouter: asClass(ApiRouter).singleton(),
    appRouter: asClass(AppRouter).singleton(),
  });
}

function addRequestServices(container: AppContainer): void {
  container.register({
    healthController: asClass(HealthController).scoped(),
    taskController: asClass(TaskController).scoped(),
    taskService: asClass(TaskService).scoped(),
    taskRepository: asClass(TaskRepository).scoped(),
  });
}

function addMiddlewares(container: AppContainer): void {
  container.register({
    requestScopeMiddleware: asClass(RequestScopeMiddleware).singleton(),
    signedInUserMiddleware: asClass(SignedInUserMiddleware).singleton(),
    authenticationHandlerMiddleware: asClass(AuthenticationHandlerMiddleware).singleton(),
    requestLoggingMiddleware: asClass(RequestLoggingMiddleware).singleton(),
    rateLimitMiddleware: asClass(RateLimitMiddleware).singleton(),
    apiHandlerMiddleware: asClass(ApiHandlerMiddleware).singleton(),
    unknownRouteMiddleware: asClass(UnknownRouteMiddleware).singleton(),
    webHostingMiddleware: asClass(WebHostingMiddleware).singleton(),
    internalErrorMiddleware: asClass(InternalErrorMiddleware).singleton(),
    userTransactionMiddleware: asClass(UserTransactionMiddleware).singleton(),
  });
}
