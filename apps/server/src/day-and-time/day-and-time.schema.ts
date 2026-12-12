import { sql } from 'drizzle-orm';
import { bigint, check, index, pgTable, text, time, timestamp } from 'drizzle-orm/pg-core';

import { createSharedColumns, createSignedInUserPolicy } from '../database/user-data-table.schema';

export const dayAndTimeSettings = pgTable(
  'day_and_time_settings',
  {
    ...createSharedColumns(),
    effectiveFrom: timestamp('effective_from', { withTimezone: true }).notNull(),
    sequence: bigint('sequence', { mode: 'number' }).generatedAlwaysAsIdentity(),
    dayStartsAt: time('day_starts_at', { precision: 0 }).notNull(),
    timeZoneMode: text('time_zone_mode').notNull(),
    timeZone: text('time_zone').notNull(),
    firstDayOfWeek: text('first_day_of_week').notNull(),
  },
  table => [
    check('day_and_time_settings_time_zone_is_nonblank', sql`${table.timeZone} <> ''`),
    check(
      'day_and_time_settings_time_zone_mode_is_known',
      sql`${table.timeZoneMode} in ('automatic', 'fixed')`
    ),
    check(
      'day_and_time_settings_first_day_of_week_is_a_day',
      sql`${table.firstDayOfWeek} in ('monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday')`
    ),
    index('day_and_time_settings_user_id_effective_from_sequence_index').on(
      table.userId,
      table.effectiveFrom,
      table.sequence
    ),
    createSignedInUserPolicy(table.userId),
  ]
).enableRLS();
