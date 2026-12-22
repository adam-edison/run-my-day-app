import type { RunEndRecord, RunStartRecord } from '@run-my-day/core/routine-run';

import type { ServerConnectionInterface } from '../../server-connection/server-connection.domain';
import { toRejection } from '../../server-connection/server-connection.error';
import type {
  RunLogApiClientInput,
  RunLogServerInterface,
  RunRecordRejection,
  RunRecordResult,
} from '../run-log.domain';

const REJECTION_BY_CODE: Partial<Record<string, RunRecordRejection>> = {
  BAD_REQUEST: 'invalidRecord',
  UNAUTHORIZED: 'unauthorized',
  FORBIDDEN: 'forbidden',
};

export class RunLogApiClient implements RunLogServerInterface {
  private readonly serverConnection: ServerConnectionInterface;

  constructor({ serverConnection }: RunLogApiClientInput) {
    this.serverConnection = serverConnection;
  }

  async recordRunStart(record: RunStartRecord, signal: AbortSignal): Promise<RunRecordResult> {
    try {
      await this.serverConnection.rpc.activityLog.recordRunStart(record, { signal });
      return { type: 'recorded' };
    } catch (error) {
      return toRejection(error, REJECTION_BY_CODE);
    }
  }

  async recordRunEnd(record: RunEndRecord, signal: AbortSignal): Promise<RunRecordResult> {
    try {
      await this.serverConnection.rpc.activityLog.recordRunEnd(record, { signal });
      return { type: 'recorded' };
    } catch (error) {
      return toRejection(error, REJECTION_BY_CODE);
    }
  }
}
