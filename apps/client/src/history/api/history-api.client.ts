import type { ActivityEvent } from '@run-my-day/core/activity-log';
import type { HistoryApiInterface } from '@run-my-day/core/history-screen';
import type {
  RunEndRecord,
  RunLogApiInterface,
  RunStartRecord,
} from '@run-my-day/core/routine-run';

import type { HistoryApiClientInput } from '../history.domain';
import type { ServerConnectionInterface } from '../../server-connection/server-connection.domain';

export class HistoryApiClient implements HistoryApiInterface, RunLogApiInterface {
  private readonly serverConnection: ServerConnectionInterface;

  constructor({ serverConnection }: HistoryApiClientInput) {
    this.serverConnection = serverConnection;
  }

  listActivityLog(signal: AbortSignal): Promise<ActivityEvent[]> {
    return this.serverConnection.rpc.activityLog.list({}, { signal });
  }

  async recordRunStart(record: RunStartRecord, signal: AbortSignal): Promise<void> {
    await this.serverConnection.rpc.activityLog.recordRunStart(record, { signal });
  }

  async recordRunEnd(record: RunEndRecord, signal: AbortSignal): Promise<void> {
    await this.serverConnection.rpc.activityLog.recordRunEnd(record, { signal });
  }
}
