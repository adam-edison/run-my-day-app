import type { ActivityEvent } from '@run-my-day/core/activity-log';
import type { HistoryApiInterface } from '@run-my-day/core/history-screen';

import type { HistoryApiClientInput } from '../history.domain';
import type { ServerConnectionInterface } from '../../server-connection/server-connection.domain';

export class HistoryApiClient implements HistoryApiInterface {
  private readonly serverConnection: ServerConnectionInterface;

  constructor({ serverConnection }: HistoryApiClientInput) {
    this.serverConnection = serverConnection;
  }

  listActivityLog(signal: AbortSignal): Promise<ActivityEvent[]> {
    return this.serverConnection.rpc.activityLog.list({}, { signal });
  }
}
