import { MAX_DAYS_AHEAD, MIN_DAYS_AHEAD } from '@run-my-day/core/calendar';
import { sql } from 'drizzle-orm';
import { check, integer, pgTable, uniqueIndex } from 'drizzle-orm/pg-core';

import { createSharedColumns, createSignedInUserPolicy } from '../database/user-data-table.schema';

export const calendarSettings = pgTable(
  'calendar_settings',
  {
    ...createSharedColumns(),
    daysAhead: integer('days_ahead').notNull(),
  },
  table => [
    check(
      'calendar_settings_days_ahead_is_allowed',
      sql`${table.daysAhead} between ${sql.raw(String(MIN_DAYS_AHEAD))} and ${sql.raw(String(MAX_DAYS_AHEAD))}`
    ),
    uniqueIndex('calendar_settings_user_id_index').on(table.userId),
    createSignedInUserPolicy(table.userId),
  ]
).enableRLS();
