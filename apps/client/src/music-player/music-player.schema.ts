import type { MusicSource, QueuedTrack } from '@run-my-day/core/music-player';
import { integer, real, sqliteTable, text } from 'drizzle-orm/sqlite-core';

export const musicPlace = sqliteTable('music_place', {
  id: integer('id').primaryKey(),
  source: text('source', { mode: 'json' }).$type<MusicSource>().notNull(),
  trackIndex: integer('track_index').notNull(),
  seconds: real('seconds').notNull(),
  isHeldByRun: integer('is_held_by_run', { mode: 'boolean' }).notNull(),
});

export const queuedMusic = sqliteTable('queued_music', {
  position: integer('position').primaryKey(),
  queued: text('queued', { mode: 'json' }).$type<QueuedTrack>().notNull(),
});
