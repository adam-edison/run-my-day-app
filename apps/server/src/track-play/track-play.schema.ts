import { index, pgTable, timestamp, uuid } from 'drizzle-orm/pg-core';

import { createSharedColumns, createSignedInUserPolicy } from '../database/user-data-table.schema';
import { track } from '../playlist/track.schema';

export const trackPlay = pgTable(
  'track_play',
  {
    ...createSharedColumns(),
    trackId: uuid('track_id')
      .notNull()
      .references(() => track.id, { onDelete: 'cascade' }),
    playedAt: timestamp('played_at', { withTimezone: true }).notNull(),
  },
  table => [
    index('track_play_track_id_index').on(table.trackId),
    index('track_play_user_id_index').on(table.userId),
    createSignedInUserPolicy(table.userId),
  ]
).enableRLS();
