import type {
  RunEndRecord,
  RunLogApiInterface,
  RunStartRecord,
} from '@run-my-day/core/routine-run';

import type { ServerConnectionInterface } from '../../server-connection/server-connection.domain';
import type { RunLogApiClientInput } from '../run-log.domain';

export class RunLogApiClient implements RunLogApiInterface {
  private readonly serverConnection: ServerConnectionInterface;

  constructor({ serverConnection }: RunLogApiClientInput) {
    this.serverConnection = serverConnection;
  }

  async recordRunStart(record: RunStartRecord): Promise<void> {
    await this.serverConnection.rpc.activityLog.recordRunStart(record);
  }

  async recordRunEnd(record: RunEndRecord): Promise<void> {
    await this.serverConnection.rpc.activityLog.recordRunEnd(record);
  }
}
