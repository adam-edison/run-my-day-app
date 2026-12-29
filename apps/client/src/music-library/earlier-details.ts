import type { CatalogTrack } from '@run-my-day/core/music-library';
import type { PlaylistTrack } from '@run-my-day/core/playlist';
import { toDetailsKey } from '@run-my-day/core/track-file';
import { type EarlierTrackDetails, toEarlierDetails } from '@run-my-day/core/track-play';
import { asc, eq } from 'drizzle-orm';

import type { DeviceDatabase, DeviceTransaction } from '../device-data/device-data.domain';
import { earlierTrackDetails } from './music-library.schema';
import { readInPages, ROWS_PER_READ } from '../device-data/table-pages';
import { readTracks } from './track-files';

export function saveEarlierDetails(transaction: DeviceTransaction, before: CatalogTrack[]): void {
  const after = readTracks(transaction);
  const saved = readAllEarlierDetails(transaction);

  for (const { details, earlierDetails } of toEarlierDetails({ before, after, saved })) {
    const key = toDetailsKey(details);
    transaction
      .insert(earlierTrackDetails)
      .values({ key, details, earlierDetails })
      .onConflictDoUpdate({ target: earlierTrackDetails.key, set: { earlierDetails } })
      .run();
  }
}

export function readEarlierDetails(
  database: DeviceDatabase,
  details: PlaylistTrack
): PlaylistTrack[] {
  const key = toDetailsKey(details);
  const isTrack = eq(earlierTrackDetails.key, key);
  const row = database.select().from(earlierTrackDetails).where(isTrack).get();
  return row?.earlierDetails ?? [];
}

function readAllEarlierDetails(transaction: DeviceTransaction): EarlierTrackDetails[] {
  const byKey = asc(earlierTrackDetails.key);
  return readInPages(offset =>
    transaction
      .select()
      .from(earlierTrackDetails)
      .orderBy(byKey)
      .limit(ROWS_PER_READ)
      .offset(offset)
      .all()
  );
}
