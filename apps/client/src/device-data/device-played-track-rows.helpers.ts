import { toDetailsKey } from '@run-my-day/core/track-file';
import { type PlayedTrack, toPlayedTracks, type TrackPlay } from '@run-my-day/core/track-play';
import { asc, sql } from 'drizzle-orm';

import { readInPages, ROWS_PER_READ, toPages } from '../music-library/table-pages';
import type { DeviceDatabase, DeviceTransaction } from './device-data.domain';
import { devicePlayedTrack } from './device-data.schema';

export function readPlayedTracks(database: DeviceDatabase | DeviceTransaction): PlayedTrack[] {
  const byKey = asc(devicePlayedTrack.key);
  const rows = readInPages(offset =>
    database
      .select()
      .from(devicePlayedTrack)
      .orderBy(byKey)
      .limit(ROWS_PER_READ)
      .offset(offset)
      .all()
  );
  return rows.map(({ key: _key, ...played }) => played);
}

export function writePlayedTracks(transaction: DeviceTransaction, played: PlayedTrack[]): void {
  const playedByKey = toPlayedTracks(played);
  const rows = [...playedByKey].map(([key, track]) => ({ key, ...track }));
  transaction.delete(devicePlayedTrack).run();
  toPages(rows).forEach(page => transaction.insert(devicePlayedTrack).values(page).run());
}

export function addPlayRow(transaction: DeviceTransaction, { track, playedAt }: TrackPlay): void {
  const key = toDetailsKey(track);
  const { playCount, lastPlayedAt } = devicePlayedTrack;
  const added = {
    playCount: sql`${playCount} + 1`,
    lastPlayedAt: sql`max(${lastPlayedAt}, ${playedAt})`,
  };
  transaction
    .insert(devicePlayedTrack)
    .values({ key, track, playCount: 1, lastPlayedAt: playedAt })
    .onConflictDoUpdate({ target: devicePlayedTrack.key, set: added })
    .run();
}
