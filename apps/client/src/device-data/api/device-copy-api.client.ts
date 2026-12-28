import type { DeviceCopy } from '@run-my-day/core/contract';

import type { ServerConnectionInterface } from '../../server-connection/server-connection.domain';
import type { DeviceCopyApiInterface } from '../device-server.domain';

export class DeviceCopyApiClient implements DeviceCopyApiInterface {
  private readonly serverConnection: ServerConnectionInterface;

  constructor({ serverConnection }: { serverConnection: ServerConnectionInterface }) {
    this.serverConnection = serverConnection;
  }

  readCopy(signal: AbortSignal): Promise<DeviceCopy> {
    return this.serverConnection.rpc.deviceSync.readCopy({}, { signal });
  }
}
