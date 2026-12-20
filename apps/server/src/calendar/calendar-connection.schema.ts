import { sql } from 'drizzle-orm';
import { check, pgTable, text, timestamp, uniqueIndex } from 'drizzle-orm/pg-core';

import { createSharedColumns, createSignedInUserPolicy } from '../database/user-data-table.schema';

export const googleCalendarConnection = pgTable(
  'google_calendar_connection',
  {
    ...createSharedColumns(),
    encryptedRefreshToken: text('encrypted_refresh_token').notNull(),
    blocksCalendarId: text('blocks_calendar_id'),
    blocksCalendarName: text('blocks_calendar_name'),
    lastReadAt: timestamp('last_read_at', { withTimezone: true }),
  },
  table => [
    check(
      'google_calendar_connection_encrypted_refresh_token_is_nonblank',
      sql`${table.encryptedRefreshToken} <> ''`
    ),
    check(
      'google_calendar_connection_blocks_calendar_is_whole',
      sql`(${table.blocksCalendarId} is null) = (${table.blocksCalendarName} is null)`
    ),
    check(
      'google_calendar_connection_blocks_calendar_id_is_nonblank',
      sql`${table.blocksCalendarId} <> ''`
    ),
    uniqueIndex('google_calendar_connection_user_id_index').on(table.userId),
    createSignedInUserPolicy(table.userId),
  ]
).enableRLS();
