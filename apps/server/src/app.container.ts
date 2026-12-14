import {
  type AwilixContainer,
  asClass,
  asFunction,
  asValue,
  createContainer,
  InjectionMode,
} from 'awilix';

import { ActivityLogController } from './activity-log/activity-log.controller';
import type {
  ActivityLogRepositoryInterface,
  ActivityLogServiceInterface,
  EditEventIdClientInterface,
  StepEditLogServiceInterface,
} from './activity-log/activity-log.domain';
import { ActivityLogRepository } from './activity-log/activity-log.repository';
import { ActivityLogService } from './activity-log/activity-log.service';
import { ApiMiddleware } from './api/api.middleware';
import { ApiRouter } from './api/api.router';
import { OrpcClient } from './api/orpc.client';
import type { AppConfig } from './app-config.domain';
import { AppRouter } from './app.router';
import { BackupMonitorService } from './backup/backup-monitor.service';
import { BackupStatusRepository } from './backup/backup-status.repository';
import { AuthenticationMiddleware } from './authentication/authentication.middleware';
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
import { DatabaseClient } from './database/database.client';
import type {
  DatabaseHandle,
  DatabaseClientInterface,
  DatabasePoolClientInterface,
  DatabaseTransaction,
} from './database/database.domain';
import { DatabasePoolClient } from './database/database-pool.client';
import { DayAndTimeController } from './day-and-time/day-and-time.controller';
import type {
  DayAndTimeRepositoryInterface,
  DayAndTimeServiceInterface,
} from './day-and-time/day-and-time.domain';
import { DayAndTimeRepository } from './day-and-time/day-and-time.repository';
import { DayAndTimeService } from './day-and-time/day-and-time.service';
import { InternalErrorMiddleware } from './error-handling/internal-error.middleware';
import { UnknownRouteMiddleware } from './error-handling/unknown-route.middleware';
import { HealthController } from './health/health.controller';
import type { HealthReaderInterface } from './health/health.domain';
import { HealthService } from './health/health.service';
import { LoggerClient } from './logging/logger.client';
import type { LogDestination, LoggerClientInterface } from './logging/logging.domain';
import { RateLimitMiddleware } from './rate-limit/rate-limit.middleware';
import { RequestLoggingMiddleware } from './request-logging/request-logging.middleware';
import { RequestScopeMiddleware } from './request-scope/request-scope.middleware';
import { TaskController } from './task/task.controller';
import type {
  TaskProgressServiceInterface,
  TaskRecurrenceServiceInterface,
  TaskRepositoryInterface,
  TaskServiceInterface,
} from './task/task.domain';
import { TaskRepository } from './task/task.repository';
import { EditEventIdClient } from './activity-log/edit-event-id.client';
import { StepEditLogService } from './activity-log/step-edit-log.service';
import { TaskProgressService } from './task/task-progress.service';
import { TaskRecurrenceService } from './task/task-recurrence.service';
import { TaskService } from './task/task.service';
import { UserTransactionMiddleware } from './transactions/user-transaction.middleware';
import { WebHostingMiddleware } from './web-hosting/web-hosting.middleware';

interface AppServices {
  appContainer: AppContainer;
  config: AppConfig;
  logDestination: LogDestination;
  loggerClient: LoggerClientInterface;
  clientAddressClient: ClientAddressClientInterface;
  clockClient: ClockClientInterface;
  databasePoolClient: DatabasePoolClientInterface;
  databaseClient: DatabaseClientInterface;
  authDatabaseClient: DatabaseHandle;
  authenticationClient: AuthenticationClientInterface;
  backupStatusRepository: BackupStatusRepository;
  backupMonitorService: BackupMonitorService;
  healthService: HealthReaderInterface;
  apiRouter: ApiRouter;
  orpcClient: OrpcClient;
  appRouter: AppRouter;
  requestScopeMiddleware: RequestScopeMiddleware;
  signedInUserMiddleware: SignedInUserMiddleware;
  authenticationMiddleware: AuthenticationMiddleware;
  requestLoggingMiddleware: RequestLoggingMiddleware;
  rateLimitMiddleware: RateLimitMiddleware;
  apiMiddleware: ApiMiddleware;
  unknownRouteMiddleware: UnknownRouteMiddleware;
  webHostingMiddleware: WebHostingMiddleware;
  internalErrorMiddleware: InternalErrorMiddleware;
  userTransactionMiddleware: UserTransactionMiddleware;
  requestId: string;
  signedInUser: SignedInUser;
  databaseTransaction: DatabaseTransaction;
  healthController: HealthController;
  taskController: TaskController;
  taskService: TaskServiceInterface;
  taskProgressService: TaskProgressServiceInterface;
  taskRecurrenceService: TaskRecurrenceServiceInterface;
  stepEditLogService: StepEditLogServiceInterface;
  editEventIdClient: EditEventIdClientInterface;
  taskRepository: TaskRepositoryInterface;
  activityLogController: ActivityLogController;
  activityLogService: ActivityLogServiceInterface;
  activityLogRepository: ActivityLogRepositoryInterface;
  dayAndTimeController: DayAndTimeController;
  dayAndTimeService: DayAndTimeServiceInterface;
  dayAndTimeRepository: DayAndTimeRepositoryInterface;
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
    logDestination: asFunction(LoggerClient.createDestination).singleton(),
    loggerClient: asClass(LoggerClient).singleton(),
    orpcClient: asClass(OrpcClient).singleton(),
    clientAddressClient: asClass(ClientAddressClient).singleton(),
    clockClient: asClass(ClockClient).singleton(),
    databasePoolClient: asClass(DatabasePoolClient).singleton(),
    databaseClient: asClass(DatabaseClient)
      .singleton()
      .disposer(databaseClient => databaseClient.close()),
    authDatabaseClient: asFunction(openAuthDatabase)
      .singleton()
      .disposer(authDatabaseClient => authDatabaseClient.close()),
    authenticationClient: asClass(BetterAuthClient).singleton(),
  });
}

function openAuthDatabase({
  config,
  databasePoolClient,
}: Pick<AppServices, 'config' | 'databasePoolClient'>): DatabaseHandle {
  const { authUrl, timeoutMilliseconds } = config.database;
  return databasePoolClient.openDatabase({ url: authUrl, timeoutMilliseconds });
}

function addServices(container: AppContainer): void {
  container.register({
    backupStatusRepository: asClass(BackupStatusRepository).singleton(),
    backupMonitorService: asClass(BackupMonitorService).singleton(),
    healthService: asClass(HealthService).singleton(),
    healthController: asClass(HealthController).singleton(),
    taskController: asClass(TaskController).singleton(),
    activityLogController: asClass(ActivityLogController).singleton(),
    dayAndTimeController: asClass(DayAndTimeController).singleton(),
    apiRouter: asClass(ApiRouter).singleton(),
    appRouter: asClass(AppRouter).singleton(),
  });
}

function addRequestServices(container: AppContainer): void {
  container.register({
    taskService: asClass(TaskService).scoped(),
    taskProgressService: asClass(TaskProgressService).scoped(),
    taskRecurrenceService: asClass(TaskRecurrenceService).scoped(),
    stepEditLogService: asClass(StepEditLogService).scoped(),
    editEventIdClient: asClass(EditEventIdClient).singleton(),
    taskRepository: asClass(TaskRepository).scoped(),
    activityLogService: asClass(ActivityLogService).scoped(),
    activityLogRepository: asClass(ActivityLogRepository).scoped(),
    dayAndTimeService: asClass(DayAndTimeService).scoped(),
    dayAndTimeRepository: asClass(DayAndTimeRepository).scoped(),
  });
}

function addMiddlewares(container: AppContainer): void {
  container.register({
    requestScopeMiddleware: asClass(RequestScopeMiddleware).singleton(),
    signedInUserMiddleware: asClass(SignedInUserMiddleware).singleton(),
    authenticationMiddleware: asClass(AuthenticationMiddleware).singleton(),
    requestLoggingMiddleware: asClass(RequestLoggingMiddleware).singleton(),
    rateLimitMiddleware: asClass(RateLimitMiddleware).singleton(),
    apiMiddleware: asClass(ApiMiddleware).singleton(),
    unknownRouteMiddleware: asClass(UnknownRouteMiddleware).singleton(),
    webHostingMiddleware: asClass(WebHostingMiddleware).singleton(),
    internalErrorMiddleware: asClass(InternalErrorMiddleware).singleton(),
    userTransactionMiddleware: asClass(UserTransactionMiddleware).singleton(),
  });
}
