import type {
  CreateRoutineRequest,
  CreateRoutineResult,
  Routine,
  RoutineChangeRequest,
  RoutineIdRequest,
  RoutineRejection,
  UpdateRoutineRequest,
} from '@run-my-day/core/routine';
import type {
  ArchiveRoutineResult,
  LoadRoutineResult,
  RoutineEditorApiInterface,
  RoutineEditorRejection,
  SaveRoutineResult,
} from '@run-my-day/core/routine-editor';
import type { RoutineApiInterface } from '@run-my-day/core/routine-screen';

import type { ServerConnectionInterface } from '../../server-connection/server-connection.domain';
import { toRejection } from '../../server-connection/server-connection.error';
import type { RoutineApiClientInput } from '../routine.domain';

const CREATE_REJECTION_BY_CODE: Partial<Record<string, RoutineRejection>> = {
  BAD_REQUEST: 'invalidName',
  UNAUTHORIZED: 'unauthorized',
  FORBIDDEN: 'forbidden',
};

const LOAD_REJECTION_BY_CODE: Partial<Record<string, RoutineEditorRejection>> = {
  NOT_FOUND: 'notFound',
  UNAUTHORIZED: 'unauthorized',
  FORBIDDEN: 'forbidden',
};

const SAVE_REJECTION_BY_CODE: Partial<Record<string, RoutineEditorRejection>> = {
  ...LOAD_REJECTION_BY_CODE,
  BAD_REQUEST: 'invalidName',
  CONFLICT: 'entryMissing',
  CONTAINS_ITSELF: 'containsItself',
  TOO_DEEP: 'tooDeep',
  UNPROCESSABLE_CONTENT: 'tooLong',
  LOCKED: 'routineLocked',
};

export class RoutineApiClient implements RoutineApiInterface, RoutineEditorApiInterface {
  private readonly serverConnection: ServerConnectionInterface;

  constructor({ serverConnection }: RoutineApiClientInput) {
    this.serverConnection = serverConnection;
  }

  listRoutines(signal: AbortSignal): Promise<Routine[]> {
    return this.serverConnection.rpc.routines.list({}, { signal });
  }

  async createRoutine(
    request: CreateRoutineRequest,
    signal: AbortSignal
  ): Promise<CreateRoutineResult> {
    try {
      const routine = await this.serverConnection.rpc.routines.create(request, { signal });
      return { type: 'created', routine };
    } catch (error) {
      return toRejection(error, CREATE_REJECTION_BY_CODE);
    }
  }

  async getRoutine(request: RoutineIdRequest, signal: AbortSignal): Promise<LoadRoutineResult> {
    try {
      const routine = await this.serverConnection.rpc.routines.get(request, { signal });
      return { type: 'loaded', routine };
    } catch (error) {
      return toRejection(error, LOAD_REJECTION_BY_CODE);
    }
  }

  async saveRoutine(
    request: UpdateRoutineRequest,
    signal: AbortSignal
  ): Promise<SaveRoutineResult> {
    try {
      const routine = await this.serverConnection.rpc.routines.update(request, { signal });
      return { type: 'saved', routine };
    } catch (error) {
      return toRejection(error, SAVE_REJECTION_BY_CODE);
    }
  }

  async archiveRoutine(
    request: RoutineChangeRequest,
    signal: AbortSignal
  ): Promise<ArchiveRoutineResult> {
    try {
      const routine = await this.serverConnection.rpc.routines.archive(request, { signal });
      return { type: 'saved', routine };
    } catch (error) {
      return toRejection(error, LOAD_REJECTION_BY_CODE);
    }
  }

  async restoreRoutine(
    request: RoutineChangeRequest,
    signal: AbortSignal
  ): Promise<ArchiveRoutineResult> {
    try {
      const routine = await this.serverConnection.rpc.routines.restore(request, { signal });
      return { type: 'saved', routine };
    } catch (error) {
      return toRejection(error, LOAD_REJECTION_BY_CODE);
    }
  }

  async pauseRun(request: RoutineIdRequest, signal: AbortSignal): Promise<void> {
    await this.serverConnection.rpc.routines.pauseRun(request, { signal });
  }

  async resumeRun(request: RoutineIdRequest, signal: AbortSignal): Promise<void> {
    await this.serverConnection.rpc.routines.resumeRun(request, { signal });
  }
}
