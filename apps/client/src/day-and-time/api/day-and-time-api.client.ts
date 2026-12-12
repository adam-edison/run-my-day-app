import { ORPCError } from '@orpc/client';
import type {
  DayAndTimeRejection,
  DayAndTimeVersion,
  SaveDayAndTimeRequest,
} from '@run-my-day/core/day-and-time';
import type {
  DayAndTimeApiInterface,
  SaveDayAndTimeResult,
} from '@run-my-day/core/day-and-time-screen';

import type { ServerConnectionInterface } from '../../server-connection/server-connection.domain';
import type { DayAndTimeApiClientInput } from '../day-and-time.domain';

const REJECTION_BY_CODE: Partial<Record<string, DayAndTimeRejection>> = {
  BAD_REQUEST: 'invalidSettings',
  UNAUTHORIZED: 'unauthorized',
  FORBIDDEN: 'forbidden',
};

export class DayAndTimeApiClient implements DayAndTimeApiInterface {
  private readonly serverConnection: ServerConnectionInterface;

  constructor({ serverConnection }: DayAndTimeApiClientInput) {
    this.serverConnection = serverConnection;
  }

  listDayAndTimeHistory(signal: AbortSignal): Promise<DayAndTimeVersion[]> {
    return this.serverConnection.rpc.dayAndTime.history({}, { signal });
  }

  async saveDayAndTime(
    request: SaveDayAndTimeRequest,
    signal: AbortSignal
  ): Promise<SaveDayAndTimeResult> {
    try {
      const version = await this.serverConnection.rpc.dayAndTime.save(request, { signal });
      return { type: 'saved', version };
    } catch (error) {
      return this.toRejection(error);
    }
  }

  private toRejection(error: unknown): SaveDayAndTimeResult {
    if (!(error instanceof ORPCError)) {
      throw error;
    }

    const rejection = REJECTION_BY_CODE[error.code];

    if (rejection === undefined) {
      throw error;
    }

    return { type: 'rejected', rejection };
  }
}
