import type { TrackPlay } from '@run-my-day/core/track-play';

import type { ServerConnectionInterface } from '../../server-connection/server-connection.domain';
import { toRejection } from '../../server-connection/server-connection.error';
import type {
  RecordPlayResult,
  TrackPlayApiClientInput,
  TrackPlayRejection,
  TrackPlayServerInterface,
} from '../track-play.domain';

const REJECTION_BY_CODE: Partial<Record<string, TrackPlayRejection>> = {
  BAD_REQUEST: 'invalidPlay',
  UNAUTHORIZED: 'unauthorized',
  FORBIDDEN: 'forbidden',
};

export class TrackPlayApiClient implements TrackPlayServerInterface {
  private readonly serverConnection: ServerConnectionInterface;

  constructor({ serverConnection }: TrackPlayApiClientInput) {
    this.serverConnection = serverConnection;
  }

  async recordPlay(play: TrackPlay, signal: AbortSignal): Promise<RecordPlayResult> {
    try {
      await this.serverConnection.rpc.trackPlays.record(play, { signal });
      return { type: 'recorded' };
    } catch (error) {
      return toRejection(error, REJECTION_BY_CODE);
    }
  }
}
