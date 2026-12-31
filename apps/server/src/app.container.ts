import { type AwilixContainer, asClass, asValue, createContainer, InjectionMode } from 'awilix';

import { ActivityLogController } from './activity-log/activity-log.controller';
import type {
  ActivityLogRepositoryInterface,
  ActivityLogServiceInterface,
  DerivedIdClientInterface,
  ItemEditLogServiceInterface,
  GroupEditLogServiceInterface,
  StepEditLogServiceInterface,
  TaskEditLogServiceInterface,
} from './activity-log/activity-log.domain';
import { ApiMiddleware } from './api/api.middleware';
import { ApiRouter } from './api/api.router';
import type { OrpcClient } from './api/orpc.client';
import type { AppConfig } from './app-config.domain';
import { AppRouter } from './app.router';
import { BackupMonitorService } from './backup/backup-monitor.service';
import { BackupStatusRepository } from './backup/backup-status.repository';
import { AuthenticationMiddleware } from './authentication/authentication.middleware';
import type {
  AuthenticationClientInterface,
  SignedInUser,
} from './authentication/authentication.domain';
import { addCalendarServices, type CalendarServices } from './calendar/calendar.container';
import { SignedInUserMiddleware } from './authentication/signed-in-user.middleware';
import type { ClientAddressClientInterface } from './client-address/client-address.domain';
import type { ClockClientInterface } from './clock/clock.domain';
import type {
  DatabaseClientInterface,
  DatabasePoolClientInterface,
  DatabaseTransaction,
} from './database/database.domain';
import { DayAndTimeController } from './day-and-time/day-and-time.controller';
import type {
  DayAndTimeRepositoryInterface,
  DayAndTimeServiceInterface,
} from './day-and-time/day-and-time.domain';
import {
  addDeviceSyncServices,
  type DeviceSyncServices,
} from './device-sync/device-sync.container';
import { ContractVersionMiddleware } from './contract-version/contract-version.middleware';
import { InternalErrorMiddleware } from './error-handling/internal-error.middleware';
import { UnknownRouteMiddleware } from './error-handling/unknown-route.middleware';
import { HealthController } from './health/health.controller';
import type { ImageStorageClientInterface } from './image-storage/image-storage.domain';
import type { HealthReaderInterface } from './health/health.domain';
import { HealthService } from './health/health.service';
import type { LogDestination, LoggerClientInterface } from './logging/logging.domain';
import { RateLimitMiddleware } from './rate-limit/rate-limit.middleware';
import { RequestLoggingMiddleware } from './request-logging/request-logging.middleware';
import { RequestScopeMiddleware } from './request-scope/request-scope.middleware';
import { addLabelServices, type LabelServices } from './label/label.container';
import { addPlaylistServices } from './playlist/playlist.container';
import { addTrackPlayServices, type MusicServices } from './track-play/track-play.container';
import { RoutineController } from './routine/routine.controller';
import type { RoutineRepositoryInterface, RoutineServiceInterface } from './routine/routine.domain';
import { TaskController } from './task/task.controller';
import { TaskImageController } from './task-image/task-image.controller';
import type {
  ImageIdClientInterface,
  TaskImageRepositoryInterface,
  TaskImageServiceInterface,
} from './task-image/task-image.domain';
import {
  addTaskCommentServices,
  type TaskCommentServices,
} from './task-comment/task-comment.container';
import { addTaskViewServices, type TaskViewServices } from './task-view/task-view.container';
import type {
  CompletionUndoServiceInterface,
  OpenTaskLockServiceInterface,
  TaskEditRefusalServiceInterface,
  TaskProgressServiceInterface,
  TaskRecurrenceServiceInterface,
  TaskRepositoryInterface,
  TaskServiceInterface,
} from './task/task.domain';
import { UserTransactionMiddleware } from './transactions/user-transaction.middleware';
import { WebHostingMiddleware } from './web-hosting/web-hosting.middleware';
import { addAppClients } from './app-clients.container';
import { addRequestServices } from './request-services.container';
import type {
  AppliedChangeRepositoryInterface,
  AppliedChangeServiceInterface,
} from './applied-change/applied-change.domain';

type ItemServices = TaskCommentServices & TaskViewServices & MusicServices & LabelServices;

interface AppServices extends CalendarServices, ItemServices, DeviceSyncServices {
  appContainer: AppContainer;
  config: AppConfig;
  logDestination: LogDestination;
  loggerClient: LoggerClientInterface;
  clientAddressClient: ClientAddressClientInterface;
  clockClient: ClockClientInterface;
  databasePoolClient: DatabasePoolClientInterface;
  databaseClient: DatabaseClientInterface;
  authenticationClient: AuthenticationClientInterface;
  imageStorageClient: ImageStorageClientInterface;
  backupStatusRepository: BackupStatusRepository;
  backupMonitorService: BackupMonitorService;
  healthService: HealthReaderInterface;
  apiRouter: ApiRouter;
  orpcClient: OrpcClient;
  appRouter: AppRouter;
  requestScopeMiddleware: RequestScopeMiddleware;
  contractVersionMiddleware: ContractVersionMiddleware;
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
  appliedChangeService: AppliedChangeServiceInterface;
  appliedChangeRepository: AppliedChangeRepositoryInterface;
  taskService: TaskServiceInterface;
  openTaskLockService: OpenTaskLockServiceInterface;
  taskEditRefusalService: TaskEditRefusalServiceInterface;
  taskProgressService: TaskProgressServiceInterface;
  completionUndoService: CompletionUndoServiceInterface;
  taskRecurrenceService: TaskRecurrenceServiceInterface;
  stepEditLogService: StepEditLogServiceInterface;
  groupEditLogService: GroupEditLogServiceInterface;
  taskEditLogService: TaskEditLogServiceInterface;
  itemEditLogService: ItemEditLogServiceInterface;
  derivedIdClient: DerivedIdClientInterface;
  taskRepository: TaskRepositoryInterface;
  taskImageController: TaskImageController;
  taskImageService: TaskImageServiceInterface;
  taskImageRepository: TaskImageRepositoryInterface;
  imageIdClient: ImageIdClientInterface;
  routineController: RoutineController;
  routineService: RoutineServiceInterface;
  routineRepository: RoutineRepositoryInterface;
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

  addAppClients(container);
  addServices(container);
  addRequestServices(container);
  addCalendarServices(container);
  addTaskCommentServices(container);
  addTaskViewServices(container);
  addPlaylistServices(container);
  addTrackPlayServices(container);
  addLabelServices(container);
  addDeviceSyncServices(container);
  addMiddlewares(container);

  return container;
}

function addServices(container: AppContainer): void {
  container.register({
    backupStatusRepository: asClass(BackupStatusRepository).singleton(),
    backupMonitorService: asClass(BackupMonitorService).singleton(),
    healthService: asClass(HealthService).singleton(),
    healthController: asClass(HealthController).singleton(),
    taskController: asClass(TaskController).singleton(),
    taskImageController: asClass(TaskImageController).singleton(),
    routineController: asClass(RoutineController).singleton(),
    activityLogController: asClass(ActivityLogController).singleton(),
    dayAndTimeController: asClass(DayAndTimeController).singleton(),
    apiRouter: asClass(ApiRouter).singleton(),
    appRouter: asClass(AppRouter).singleton(),
  });
}

function addMiddlewares(container: AppContainer): void {
  container.register({
    requestScopeMiddleware: asClass(RequestScopeMiddleware).singleton(),
    contractVersionMiddleware: asClass(ContractVersionMiddleware).singleton(),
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
