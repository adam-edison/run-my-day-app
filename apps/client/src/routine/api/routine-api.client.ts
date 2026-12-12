import { ORPCError } from '@orpc/client';
import type {
  CreateRoutineRequest,
  Routine,
  RoutineIdRequest,
  RoutineRejection,
  UpdateRoutineRequest,
} from '@run-my-day/core/routine';
import type {
  LoadRoutineResult,
  RoutineEditorApiInterface,
  RoutineEditorRejection,
  SaveRoutineResult,
} from '@run-my-day/core/routine-editor';
import type { CreateRoutineResult, RoutineApiInterface } from '@run-my-day/core/routine-screen';

import type { ServerConnectionInterface } from '../../server-connection/server-connection.domain';
import { toRequestRejection } from '../../server-connection/server-connection.error';
import type { RoutineApiClientInput } from '../routine.domain';

const REJECTION_BY_CODE: Partial<Record<string, RoutineRejection>> = {
  BAD_REQUEST: 'invalidName',
  UNPROCESSABLE_CONTENT: 'invalidName',
  UNAUTHORIZED: 'unauthorized',
  FORBIDDEN: 'forbidden',
};

const ROUTINE_REJECTION_BY_CODE: Partial<Record<string, RoutineEditorRejection>> = {
  NOT_FOUND: 'notFound',
  UNAUTHORIZED: 'unauthorized',
  FORBIDDEN: 'forbidden',
};

const SAVE_REJECTION_BY_CODE: Partial<Record<string, RoutineEditorRejection>> = {
  ...REJECTION_BY_CODE,
  ...ROUTINE_REJECTION_BY_CODE,
  CONFLICT: 'entryMissing',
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
      return toRequestRejection(error, REJECTION_BY_CODE);
    }
  }

  async getRoutine(request: RoutineIdRequest, signal: AbortSignal): Promise<LoadRoutineResult> {
    try {
      const routine = await this.serverConnection.rpc.routines.get(request, { signal });
      return { type: 'loaded', routine };
    } catch (error) {
      return toRequestRejection(error, ROUTINE_REJECTION_BY_CODE);
    }
  }

  async saveRoutine(
    request: UpdateRoutineRequest,
    signal: AbortSignal
  ): Promise<SaveRoutineResult> {
    try {
      await this.serverConnection.rpc.routines.update(request, { signal });
      return { type: 'saved' };
    } catch (error) {
      if (error instanceof ORPCError && error.code === 'ROUTINE_CONTAINS_ITSELF') {
        return { type: 'containsItself', message: error.message };
      }

      return toRequestRejection(error, SAVE_REJECTION_BY_CODE);
    }
  }
}
