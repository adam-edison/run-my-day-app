import type {
  CreateRoutineRequest,
  EstimatedTask,
  Routine,
  RoutineEntryRequest,
  RoutineIdRequest,
  UpdateRoutineRequest,
} from '@run-my-day/core/routine';

import type { Task } from '@run-my-day/core/task';

import type { ActivityLogRepositoryInterface } from '../activity-log/activity-log.domain';
import type { api } from '../api/api.domain';
import type { SignedInUser } from '../authentication/authentication.domain';
import type { ClockClientInterface } from '../clock/clock.domain';
import type { DatabaseTransaction } from '../database/database.domain';
import type { TaskRepositoryInterface } from '../task/task.domain';

export interface NewRoutine extends CreateRoutineRequest {
  userId: string;
}

export type SavedRoutineEntry = RoutineEntryRequest & { id: string };

export interface SavedRoutine extends Omit<Routine, 'entries'> {
  entries: SavedRoutineEntry[];
}

export interface ArchiveChange {
  isChanged: boolean;
}

export interface SavedEntries {
  tasksById: Map<string, Task>;
  routinesById: Map<string, SavedRoutine>;
}

export interface RoutineRepositoryInterface {
  createRoutine(routine: NewRoutine): Promise<SavedRoutine>;
  findRoutines(userId: string): Promise<SavedRoutine[]>;
  lockRoutines(userId: string): Promise<void>;
  updateRoutine(update: UpdateRoutineRequest, userId: string): Promise<SavedRoutine>;
  setArchived(
    request: RoutineIdRequest,
    isArchived: boolean,
    userId: string
  ): Promise<ArchiveChange>;
}

export interface RoutineServiceInterface {
  createRoutine(request: CreateRoutineRequest): Promise<Routine>;
  findRoutines(): Promise<Routine[]>;
  getRoutine(request: RoutineIdRequest): Promise<Routine>;
  updateRoutine(request: UpdateRoutineRequest): Promise<Routine>;
  setArchived(request: RoutineIdRequest, isArchived: boolean): Promise<Routine>;
  pauseRun(request: RoutineIdRequest): Promise<void>;
  resumeRun(request: RoutineIdRequest): Promise<void>;
  refuseTooLongRoutinesWithTask(task: EstimatedTask): Promise<void>;
}

export interface RoutineRepositoryInput {
  databaseTransaction: DatabaseTransaction;
}

export interface RoutineServiceInput {
  signedInUser: SignedInUser;
  routineRepository: RoutineRepositoryInterface;
  taskRepository: TaskRepositoryInterface;
  activityLogRepository: ActivityLogRepositoryInterface;
  clockClient: ClockClientInterface;
}

export interface RoutineControllerInput {
  userTransactionMiddleware: { signedInApi: ReturnType<typeof api.use> };
}
