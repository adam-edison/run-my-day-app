import { sql } from 'drizzle-orm';
import { playlistOrderSchema, type PlaylistOrder } from '@run-my-day/core/playlist';
import { check, index, pgTable, text } from 'drizzle-orm/pg-core';

import {
  createArchivableItemColumns,
  createKnownValueCheck,
  createSignedInUserPolicy,
} from '../database/user-data-table.schema';

export const playlist = pgTable(
  'playlist',
  {
    ...createArchivableItemColumns(),
    order: text('order').$type<PlaylistOrder>().notNull().default('inOrder'),
  },
  table => [
    check('playlist_name_is_nonblank', sql`${table.name} <> ''`),
    createKnownValueCheck('playlist_order_is_known', table.order, playlistOrderSchema.options),
    index('playlist_user_id_created_at_sequence_index').on(
      table.userId,
      table.createdAt,
      table.sequence
    ),
    createSignedInUserPolicy(table.userId),
  ]
).enableRLS();
