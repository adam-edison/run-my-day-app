import type { MusicSource, QueuedTrack } from '@run-my-day/core/music-player';
import { integer, real, sqliteTable, text } from 'drizzle-orm/sqlite-core';

export const musicPlace = sqliteTable('music_place', {
  id: integer('id').primaryKey(),
  source: text('source', { mode: 'json' }).$type<MusicSource>().notNull(),
  trackIndex: integer('track_index').notNull(),
  seconds: real('seconds').notNull(),
  heardSeconds: real('heard_seconds').notNull().default(0),
  isPlayRecorded: integer('is_play_recorded', { mode: 'boolean' }).notNull().default(false),
  heldByRun: text('held_by_run'),
});

export const queuedMusic = sqliteTable('queued_music', {
  position: integer('position').primaryKey(),
  queued: text('queued', { mode: 'json' }).$type<QueuedTrack>().notNull(),
});
