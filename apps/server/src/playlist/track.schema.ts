import { sql } from 'drizzle-orm';
import { check, doublePrecision, index, pgTable, text } from 'drizzle-orm/pg-core';

import { createSharedColumns, createSignedInUserPolicy } from '../database/user-data-table.schema';

export const track = pgTable(
  'track',
  {
    ...createSharedColumns(),
    title: text('title'),
    artist: text('artist'),
    album: text('album'),
    lengthInSeconds: doublePrecision('length_in_seconds').notNull(),
    fileName: text('file_name').notNull(),
  },
  table => [
    check('track_length_is_positive', sql`${table.lengthInSeconds} > 0`),
    index('track_user_id_index').on(table.userId),
    createSignedInUserPolicy(table.userId),
  ]
).enableRLS();

export const trackColumns = {
  fileName: track.fileName,
  lengthInSeconds: track.lengthInSeconds,
  title: track.title,
  artist: track.artist,
  album: track.album,
};
