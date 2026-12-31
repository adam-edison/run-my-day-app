import { type PlayedTrack, toPlayedTracks, type TrackPlay } from '@run-my-day/core/track-play';

import type {
  RecordPlayResult,
  TrackPlayServerInterface,
} from '../../../src/music-library/track-play.domain';

export class TrackPlayServerFake implements TrackPlayServerInterface {
  readonly plays = new Map<string, TrackPlay>();

  async recordPlay(play: TrackPlay): Promise<RecordPlayResult> {
    this.plays.set(play.id, play);
    return { type: 'recorded' };
  }

  async listPlayedTracks(): Promise<PlayedTrack[]> {
    const played = [...this.plays.values()].map(({ track, playedAt }) => ({
      track,
      playCount: 1,
      lastPlayedAt: playedAt,
    }));
    const playedByKey = toPlayedTracks(played);
    return [...playedByKey.values()];
  }
}
