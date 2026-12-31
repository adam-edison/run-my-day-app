import type { PlayedTrack, TrackPlay } from '@run-my-day/core/track-play';

import type { api } from '../api/api.domain';
import type { SignedInUser } from '../authentication/authentication.domain';
import type { DatabaseTransaction } from '../database/database.domain';
import type { TrackRepositoryInterface } from '../playlist/playlist.domain';

export interface TrackPlayRepositoryInterface {
  recordPlay(play: TrackPlay, userId: string): Promise<void>;
  findPlayedTracks(userId: string): Promise<PlayedTrack[]>;
}

export interface TrackPlayServiceInterface {
  recordPlay(play: TrackPlay): Promise<void>;
  findPlayedTracks(): Promise<PlayedTrack[]>;
}

export interface TrackPlayRepositoryInput {
  databaseTransaction: DatabaseTransaction;
  trackRepository: TrackRepositoryInterface;
}

export interface TrackPlayServiceInput {
  signedInUser: SignedInUser;
  trackPlayRepository: TrackPlayRepositoryInterface;
}

export interface TrackPlayControllerInput {
  userTransactionMiddleware: { signedInApi: ReturnType<typeof api.use> };
}
