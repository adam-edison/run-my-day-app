import type {
  CreateRoutineRequest,
  CreateRoutineResult,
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
import type { RoutineApiInterface } from '@run-my-day/core/routine-screen';

import type { ServerConnectionInterface } from '../../server-connection/server-connection.domain';
import { toRejection } from '../../server-connection/server-connection.error';
import type { RoutineApiClientInput } from '../routine.domain';

const CREATE_REJECTION_BY_CODE: Partial<Record<string, RoutineRejection>> = {
  BAD_REQUEST: 'invalidName',
  UNAUTHORIZED: 'unauthorized',
  FORBIDDEN: 'forbidden',
};

const EDIT_REJECTION_BY_CODE: Partial<Record<string, RoutineEditorRejection>> = {
  ...CREATE_REJECTION_BY_CODE,
  NOT_FOUND: 'notFound',
  CONFLICT: 'taskMissing',
  UNPROCESSABLE_CONTENT: 'tooLong',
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
      return toRejection(error, EDIT_REJECTION_BY_CODE);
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
      return toRejection(error, EDIT_REJECTION_BY_CODE);
    }
  }
}
