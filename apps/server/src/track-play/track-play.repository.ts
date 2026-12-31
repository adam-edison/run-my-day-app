import type { PlayedTrack, TrackPlay } from '@run-my-day/core/track-play';
import { count, eq, max } from 'drizzle-orm';

import type { DatabaseTransaction } from '../database/database.domain';
import type { TrackRepositoryInterface } from '../playlist/playlist.domain';
import { track, trackColumns } from '../playlist/track.schema';
import type { TrackPlayRepositoryInput, TrackPlayRepositoryInterface } from './track-play.domain';
import { trackPlay } from './track-play.schema';

export class TrackPlayRepository implements TrackPlayRepositoryInterface {
  private readonly transaction: DatabaseTransaction;
  private readonly trackRepository: TrackRepositoryInterface;

  constructor({ databaseTransaction, trackRepository }: TrackPlayRepositoryInput) {
    this.transaction = databaseTransaction;
    this.trackRepository = trackRepository;
  }

  async recordPlay({ id, playedAt, track: played }: TrackPlay, userId: string): Promise<void> {
    await this.trackRepository.saveTracks([played], userId);
    const trackId = this.trackRepository.toTrackId(played, userId);
    await this.transaction
      .insert(trackPlay)
      .values({ id, userId, trackId, playedAt: new Date(playedAt) })
      .onConflictDoNothing({ target: trackPlay.id });
  }

  async findPlayedTracks(userId: string): Promise<PlayedTrack[]> {
    const isPlayedTrack = eq(trackPlay.trackId, track.id);
    const ownedByUser = eq(trackPlay.userId, userId);
    const playCount = count(trackPlay.id);
    const lastPlayedAt = max(trackPlay.playedAt);
    const rows = await this.transaction
      .select({ track: trackColumns, playCount, lastPlayedAt })
      .from(track)
      .innerJoin(trackPlay, isPlayedTrack)
      .where(ownedByUser)
      .groupBy(track.id)
      .orderBy(track.id);
    return rows.flatMap(({ lastPlayedAt: last, ...played }) =>
      last === null ? [] : [{ ...played, lastPlayedAt: last.toISOString() }]
    );
  }
}
