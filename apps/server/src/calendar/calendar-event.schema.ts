import { sql } from 'drizzle-orm';
import { check, date, index, pgTable, text, timestamp, uniqueIndex } from 'drizzle-orm/pg-core';

import { createSharedColumns, createSignedInUserPolicy } from '../database/user-data-table.schema';

export const calendarEvent = pgTable(
  'calendar_event',
  {
    ...createSharedColumns(),
    googleEventId: text('google_event_id').notNull(),
    title: text('title').notNull(),
    kind: text('kind').notNull(),
    startsAt: timestamp('starts_at', { withTimezone: true }),
    endsAt: timestamp('ends_at', { withTimezone: true }),
    startDate: date('start_date'),
    endDate: date('end_date'),
  },
  table => [
    check('calendar_event_google_event_id_is_nonblank', sql`${table.googleEventId} <> ''`),
    check('calendar_event_kind_is_known', sql`${table.kind} in ('timed', 'allDay')`),
    check(
      'calendar_event_times_match_kind',
      sql`case
        when ${table.kind} = 'timed' then ${table.startsAt} is not null and ${table.endsAt} is not null and ${table.startDate} is null and ${table.endDate} is null
        when ${table.kind} = 'allDay' then ${table.startDate} is not null and ${table.endDate} is not null and ${table.startsAt} is null and ${table.endsAt} is null
        else false
      end`
    ),
    uniqueIndex('calendar_event_user_id_google_event_id_index').on(
      table.userId,
      table.googleEventId
    ),
    index('calendar_event_user_id_index').on(table.userId),
    createSignedInUserPolicy(table.userId),
  ]
).enableRLS();
