import type { TrackPlay } from '@run-my-day/core/track-play';

import type { ServerConnectionInterface } from '../server-connection/server-connection.domain';

export interface TrackPlayApiClientInput {
  serverConnection: ServerConnectionInterface;
}

export type TrackPlayRejection = 'invalidPlay' | 'unauthorized' | 'forbidden';

export type RecordPlayResult =
  { type: 'recorded' } | { type: 'rejected'; rejection: TrackPlayRejection };

export interface TrackPlayServerInterface {
  recordPlay(play: TrackPlay, signal: AbortSignal): Promise<RecordPlayResult>;
}
