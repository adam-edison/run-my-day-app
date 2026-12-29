import type { PlayedTrack, TrackPlay } from '@run-my-day/core/track-play';

import type {
  TrackPlayRepositoryInterface,
  TrackPlayServiceInput,
  TrackPlayServiceInterface,
} from './track-play.domain';

export class TrackPlayService implements TrackPlayServiceInterface {
  private readonly trackPlayRepository: TrackPlayRepositoryInterface;
  private readonly userId: string;

  constructor({ signedInUser, trackPlayRepository }: TrackPlayServiceInput) {
    this.userId = signedInUser.id;
    this.trackPlayRepository = trackPlayRepository;
  }

  recordPlay(play: TrackPlay): Promise<void> {
    return this.trackPlayRepository.recordPlay(play, this.userId);
  }

  findPlayedTracks(): Promise<PlayedTrack[]> {
    return this.trackPlayRepository.findPlayedTracks(this.userId);
  }
}
