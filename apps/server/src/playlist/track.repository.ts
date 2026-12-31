import type { PlaylistTrack } from '@run-my-day/core/playlist';

import type { DerivedIdClientInterface } from '../activity-log/activity-log.domain';
import type { DatabaseTransaction } from '../database/database.domain';
import type { TrackRepositoryInput, TrackRepositoryInterface } from './playlist.domain';
import { track } from './track.schema';

export class TrackRepository implements TrackRepositoryInterface {
  private readonly transaction: DatabaseTransaction;
  private readonly derivedIdClient: DerivedIdClientInterface;

  constructor({ databaseTransaction, derivedIdClient }: TrackRepositoryInput) {
    this.transaction = databaseTransaction;
    this.derivedIdClient = derivedIdClient;
  }

  async saveTracks(tracks: PlaylistTrack[], userId: string): Promise<void> {
    const rows = tracks.map(values => ({ ...values, id: this.toTrackId(values, userId), userId }));
    await this.transaction.insert(track).values(rows).onConflictDoNothing({ target: track.id });
  }

  toTrackId(
    { title, artist, album, lengthInSeconds, fileName }: PlaylistTrack,
    userId: string
  ): string {
    const values = JSON.stringify([title, artist, album, lengthInSeconds, fileName]);
    return this.derivedIdClient.toDerivedId(userId, values);
  }
}
