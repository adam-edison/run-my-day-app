import type { RunningDevice } from '@run-my-day/core/running-device';

import type { ServerConnectionInterface } from '../../server-connection/server-connection.domain';
import { toRejection } from '../../server-connection/server-connection.error';
import type { RunLogApiClientInput, RunRecordRejection, RunRecordResult } from '../run-log.domain';
import type { RunningDeviceServerInterface } from '../running-device.domain';

const REJECTION_BY_CODE: Partial<Record<string, RunRecordRejection>> = {
  BAD_REQUEST: 'invalidRecord',
  PAYLOAD_TOO_LARGE: 'invalidRecord',
  UNAUTHORIZED: 'unauthorized',
  FORBIDDEN: 'forbidden',
};

export class RunningDeviceApiClient implements RunningDeviceServerInterface {
  private readonly serverConnection: ServerConnectionInterface;

  constructor({ serverConnection }: RunLogApiClientInput) {
    this.serverConnection = serverConnection;
  }

  async readRunningDevice(signal: AbortSignal): Promise<RunningDevice | null> {
    const answer = await this.serverConnection.rpc.runningDevice.read({}, { signal });
    return answer.runningDevice;
  }

  async saveRunningDevice(
    runningDevice: RunningDevice,
    signal: AbortSignal
  ): Promise<RunRecordResult> {
    try {
      await this.serverConnection.rpc.runningDevice.save(runningDevice, { signal });
      return { type: 'recorded' };
    } catch (error) {
      return toRejection(error, REJECTION_BY_CODE);
    }
  }
}
