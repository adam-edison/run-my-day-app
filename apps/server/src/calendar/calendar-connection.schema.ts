import { sql } from 'drizzle-orm';
import { check, pgTable, text, uniqueIndex } from 'drizzle-orm/pg-core';

import { createSharedColumns, createSignedInUserPolicy } from '../database/user-data-table.schema';

export const googleCalendarConnection = pgTable(
  'google_calendar_connection',
  {
    ...createSharedColumns(),
    encryptedRefreshToken: text('encrypted_refresh_token').notNull(),
  },
  table => [
    check(
      'google_calendar_connection_encrypted_refresh_token_is_nonblank',
      sql`${table.encryptedRefreshToken} <> ''`
    ),
    uniqueIndex('google_calendar_connection_user_id_index').on(table.userId),
    createSignedInUserPolicy(table.userId),
  ]
).enableRLS();
