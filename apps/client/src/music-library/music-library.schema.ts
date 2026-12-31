import type {
  CatalogTrack,
  MusicFolderProblem,
  UnaddedFileReason,
} from '@run-my-day/core/music-library';
import type { PlaylistTrack } from '@run-my-day/core/playlist';
import { integer, primaryKey, real, sqliteTable, text } from 'drizzle-orm/sqlite-core';

import type { OpenScan } from './music-library.domain';

export const musicFolders = sqliteTable('music_folders', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  addedOrder: integer('added_order').notNull(),
  problem: text('problem').$type<MusicFolderProblem>(),
  openScan: text('open_scan').$type<OpenScan>(),
});

export const catalogTracks = sqliteTable(
  'catalog_tracks',
  {
    folderId: text('folder_id')
      .notNull()
      .references(() => musicFolders.id),
    path: text('path').notNull(),
    addedAt: text('added_at').notNull(),
    isMissing: integer('is_missing', { mode: 'boolean' }).notNull().default(false),
    title: text('title'),
    artist: text('artist'),
    album: text('album'),
    albumArtist: text('album_artist'),
    discNumber: integer('disc_number'),
    trackNumber: integer('track_number'),
    genres: text('genres', { mode: 'json' }).$type<string[]>().notNull().default([]),
    year: integer('year'),
    bpm: integer('bpm'),
    key: text('key'),
    language: text('language'),
    mood: text('mood'),
    lengthInSeconds: real('length_in_seconds').notNull(),
  },
  table => [primaryKey({ columns: [table.folderId, table.path] })]
);

export const scannedFiles = sqliteTable(
  'scanned_files',
  {
    folderId: text('folder_id')
      .notNull()
      .references(() => musicFolders.id),
    path: text('path').notNull(),
    size: integer('size').notNull(),
    modifiedAt: integer('modified_at').notNull(),
  },
  table => [primaryKey({ columns: [table.folderId, table.path] })]
);

export const tracksBeforeScan = sqliteTable(
  'tracks_before_scan',
  {
    folderId: text('folder_id')
      .notNull()
      .references(() => musicFolders.id),
    path: text('path').notNull(),
    track: text('track', { mode: 'json' }).$type<CatalogTrack>().notNull(),
  },
  table => [primaryKey({ columns: [table.folderId, table.path] })]
);

export const trackFiles = sqliteTable('track_files', {
  entryId: text('entry_id').primaryKey(),
  details: text('details', { mode: 'json' }).$type<PlaylistTrack>().notNull(),
  previousDetails: text('previous_details', { mode: 'json' }).$type<PlaylistTrack>(),
  knownDetails: text('known_details', { mode: 'json' }).$type<PlaylistTrack[]>().notNull(),
});

export const earlierTrackDetails = sqliteTable('earlier_track_details', {
  key: text('key').primaryKey(),
  details: text('details', { mode: 'json' }).$type<PlaylistTrack>().notNull(),
  earlierDetails: text('earlier_details', { mode: 'json' }).$type<PlaylistTrack[]>().notNull(),
});

export const unaddedFiles = sqliteTable(
  'unadded_files',
  {
    folderId: text('folder_id')
      .notNull()
      .references(() => musicFolders.id),
    path: text('path').notNull(),
    reason: text('reason').$type<UnaddedFileReason>().notNull(),
  },
  table => [primaryKey({ columns: [table.folderId, table.path] })]
);
