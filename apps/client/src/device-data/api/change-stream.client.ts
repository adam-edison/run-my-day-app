import { ORPCError } from '@orpc/client';
import type { ChangeSignal } from '@run-my-day/core/contract';
import type { ChangeStreamInterface, WatchEnd } from '@run-my-day/core/sync';

import type { ServerConnectionInterface } from '../../server-connection/server-connection.domain';

export class ChangeStreamClient implements ChangeStreamInterface {
  private readonly serverConnection: ServerConnectionInterface;

  constructor({ serverConnection }: { serverConnection: ServerConnectionInterface }) {
    this.serverConnection = serverConnection;
  }

  async watch(onSignal: (signal: ChangeSignal) => void, signal: AbortSignal): Promise<WatchEnd> {
    try {
      const signals = await this.serverConnection.rpc.deviceSync.watchChanges({}, { signal });

      for await (const received of signals) {
        onSignal(received);
      }

      return 'ended';
    } catch (error) {
      if (error instanceof ORPCError && error.code === 'UNAUTHORIZED') {
        return 'sessionRejected';
      }

      throw error;
    }
  }
}
