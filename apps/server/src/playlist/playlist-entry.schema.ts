import { index, integer, pgTable, unique, uuid } from 'drizzle-orm/pg-core';

import { createSharedColumns, createSignedInUserPolicy } from '../database/user-data-table.schema';
import { playlist } from './playlist.schema';
import { track } from './track.schema';

export const playlistEntry = pgTable(
  'playlist_entry',
  {
    ...createSharedColumns(),
    playlistId: uuid('playlist_id')
      .notNull()
      .references(() => playlist.id, { onDelete: 'cascade' }),
    position: integer('position').notNull(),
    trackId: uuid('track_id')
      .notNull()
      .references(() => track.id, { onDelete: 'cascade' }),
  },
  table => [
    unique('playlist_entry_playlist_id_position_unique').on(table.playlistId, table.position),
    index('playlist_entry_track_id_index').on(table.trackId),
    index('playlist_entry_user_id_index').on(table.userId),
    createSignedInUserPolicy(table.userId),
  ]
).enableRLS();
