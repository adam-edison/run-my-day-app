import { asc, eq } from 'drizzle-orm';

import type { DatabaseClientInterface } from '../../src/database/database.domain';
import { playlistEntry } from '../../src/playlist/playlist-entry.schema';
import { track } from '../../src/playlist/track.schema';

export class TestTrackRepository {
  private readonly databaseClient: DatabaseClientInterface;

  constructor({ databaseClient }: { databaseClient: DatabaseClientInterface }) {
    this.databaseClient = databaseClient;
  }

  async findLengthsInPlaylist(playlistId: string): Promise<number[]> {
    const isTrackOfEntry = eq(playlistEntry.trackId, track.id);
    const belongsToPlaylist = eq(playlistEntry.playlistId, playlistId);
    const rows = await this.databaseClient.database
      .selectDistinct({ id: track.id, lengthInSeconds: track.lengthInSeconds })
      .from(track)
      .innerJoin(playlistEntry, isTrackOfEntry)
      .where(belongsToPlaylist)
      .orderBy(asc(track.lengthInSeconds));
    return rows.map(row => row.lengthInSeconds);
  }
}
