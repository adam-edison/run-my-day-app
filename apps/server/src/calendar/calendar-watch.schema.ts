import { sql } from 'drizzle-orm';
import { check, pgTable, text, timestamp, uniqueIndex } from 'drizzle-orm/pg-core';

import { createSharedColumns, createSignedInUserPolicy } from '../database/user-data-table.schema';

export const calendarWatch = pgTable(
  'calendar_watch',
  {
    ...createSharedColumns(),
    calendarId: text('calendar_id').notNull(),
    channelId: text('channel_id').notNull(),
    resourceId: text('resource_id').notNull(),
    address: text('address').notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  },
  table => [
    check('calendar_watch_calendar_id_is_nonblank', sql`${table.calendarId} <> ''`),
    check('calendar_watch_channel_id_is_nonblank', sql`${table.channelId} <> ''`),
    check('calendar_watch_resource_id_is_nonblank', sql`${table.resourceId} <> ''`),
    check('calendar_watch_address_is_nonblank', sql`${table.address} <> ''`),
    uniqueIndex('calendar_watch_user_id_calendar_id_index').on(table.userId, table.calendarId),
    createSignedInUserPolicy(table.userId),
  ]
).enableRLS();
