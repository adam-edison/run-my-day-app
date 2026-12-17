import type {
  CreateRoutineRequest,
  Routine,
  RoutineIdRequest,
  SavedRoutine,
  UpdateRoutineRequest,
} from '@run-my-day/core/routine';

import type { api } from '../api/api.domain';
import type { SignedInUser } from '../authentication/authentication.domain';
import type { DatabaseTransaction } from '../database/database.domain';
import type { TaskRepositoryInterface } from '../task/task.domain';

export interface NewRoutine extends CreateRoutineRequest {
  userId: string;
}

export interface RoutineRepositoryInterface {
  createRoutine(routine: NewRoutine): Promise<SavedRoutine>;
  findRoutines(userId: string): Promise<SavedRoutine[]>;
  lockRoutines(userId: string): Promise<void>;
  updateRoutine(update: UpdateRoutineRequest, userId: string): Promise<SavedRoutine>;
  deleteRoutine(request: RoutineIdRequest, userId: string): Promise<void>;
}

export interface RoutineServiceInterface {
  createRoutine(request: CreateRoutineRequest): Promise<Routine>;
  findRoutines(): Promise<Routine[]>;
  getRoutine(request: RoutineIdRequest): Promise<Routine>;
  updateRoutine(request: UpdateRoutineRequest): Promise<Routine>;
  deleteRoutine(request: RoutineIdRequest): Promise<void>;
}

export interface RoutineRepositoryInput {
  databaseTransaction: DatabaseTransaction;
}

export interface RoutineServiceInput {
  signedInUser: SignedInUser;
  routineRepository: RoutineRepositoryInterface;
  taskRepository: TaskRepositoryInterface;
}

export interface RoutineControllerInput {
  userTransactionMiddleware: { signedInApi: ReturnType<typeof api.use> };
}
