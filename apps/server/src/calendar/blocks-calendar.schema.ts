import { sql } from 'drizzle-orm';
import { check, pgTable, text, timestamp, unique } from 'drizzle-orm/pg-core';

import { createSharedColumns, createSignedInUserPolicy } from '../database/user-data-table.schema';

export const blocksCalendar = pgTable(
  'blocks_calendar',
  {
    ...createSharedColumns(),
    calendarId: text('calendar_id').notNull(),
    name: text('name').notNull(),
    lastReadAt: timestamp('last_read_at', { withTimezone: true }),
  },
  table => [
    check('blocks_calendar_calendar_id_is_nonblank', sql`${table.calendarId} <> ''`),
    unique('blocks_calendar_user_id_calendar_id_unique').on(table.userId, table.calendarId),
    createSignedInUserPolicy(table.userId),
  ]
).enableRLS();
