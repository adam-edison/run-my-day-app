import type {
  CreateRoutineRequest,
  RoutineIdRequest,
  RoutineUpdate,
  SavedRoutine,
  SentRoutine,
  UpdateRoutineRequest,
} from '@run-my-day/core/routine';

import type { ActivityLogRepositoryInterface } from '../activity-log/activity-log.domain';
import type { api } from '../api/api.domain';
import type { SignedInUser } from '../authentication/authentication.domain';
import type { ClockClientInterface } from '../clock/clock.domain';
import type { DatabaseTransaction } from '../database/database.domain';
import type { MusicSettingServiceInterface } from '../music-setting/music-setting.domain';
import type { TaskRepositoryInterface } from '../task/task.domain';
import type { TaskRecurrenceServiceInterface } from '../task/task-recurrence.domain';
import type { TaskViewRepositoryInterface } from '../task-view/task-view.domain';

export interface NewRoutine extends CreateRoutineRequest {
  userId: string;
}

export interface ArchiveChange {
  isChanged: boolean;
}

export type StoredRoutine = Omit<SavedRoutine, 'lastRunAt'>;

export interface RoutineRepositoryInterface {
  createRoutine(routine: NewRoutine): Promise<StoredRoutine>;
  findRoutines(userId: string): Promise<StoredRoutine[]>;
  lockRoutines(userId: string): Promise<void>;
  updateRoutine(update: RoutineUpdate, userId: string): Promise<StoredRoutine>;
  setArchived(
    request: RoutineIdRequest,
    isArchived: boolean,
    userId: string
  ): Promise<ArchiveChange>;
}

export interface RoutineServiceInterface {
  createRoutine(request: CreateRoutineRequest): Promise<SentRoutine>;
  findRoutines(): Promise<SentRoutine[]>;
  getRoutine(request: RoutineIdRequest): Promise<SentRoutine>;
  updateRoutine(request: UpdateRoutineRequest): Promise<SentRoutine>;
  setArchived(request: RoutineIdRequest, isArchived: boolean): Promise<SentRoutine>;
}

export interface RoutineRepositoryInput {
  databaseTransaction: DatabaseTransaction;
}

export interface RoutineServiceInput {
  signedInUser: SignedInUser;
  routineRepository: RoutineRepositoryInterface;
  taskRepository: TaskRepositoryInterface;
  taskViewRepository: TaskViewRepositoryInterface;
  taskRecurrenceService: TaskRecurrenceServiceInterface;
  activityLogRepository: ActivityLogRepositoryInterface;
  musicSettingService: MusicSettingServiceInterface;
  clockClient: ClockClientInterface;
}

export interface RoutineControllerInput {
  userTransactionMiddleware: { signedInApi: ReturnType<typeof api.use> };
}
