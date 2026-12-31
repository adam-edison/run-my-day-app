import { type PlayedTrack, toPlayedTracks, type TrackPlay } from '@run-my-day/core/track-play';

import type { TrackPlayRepositoryInterface } from '../../../src/track-play/track-play.domain';

export class TrackPlayRepositoryFake implements TrackPlayRepositoryInterface {
  private readonly playsByUser = new Map<string, TrackPlay[]>();

  async recordPlay(play: TrackPlay, userId: string): Promise<void> {
    const plays = this.playsByUser.get(userId) ?? [];
    const others = plays.filter(({ id }) => id !== play.id);
    this.playsByUser.set(userId, [...others, play]);
  }

  async findPlayedTracks(userId: string): Promise<PlayedTrack[]> {
    const plays = this.playsByUser.get(userId) ?? [];
    const played = plays.map(({ track, playedAt }) => ({
      track,
      playCount: 1,
      lastPlayedAt: playedAt,
    }));
    const playedByKey = toPlayedTracks(played);
    return [...playedByKey.values()];
  }
}
