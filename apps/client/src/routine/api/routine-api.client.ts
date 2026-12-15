import type {
  CreateRoutineRequest,
  CreateRoutineResult,
  Routine,
  RoutineRejection,
} from '@run-my-day/core/routine';
import type { RoutineApiInterface } from '@run-my-day/core/routine-screen';

import type { ServerConnectionInterface } from '../../server-connection/server-connection.domain';
import { toRejection } from '../../server-connection/server-connection.error';
import type { RoutineApiClientInput } from '../routine.domain';

const CREATE_REJECTION_BY_CODE: Partial<Record<string, RoutineRejection>> = {
  BAD_REQUEST: 'invalidName',
  UNAUTHORIZED: 'unauthorized',
  FORBIDDEN: 'forbidden',
};

export class RoutineApiClient implements RoutineApiInterface {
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
}
