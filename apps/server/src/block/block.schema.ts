import { maxBufferMinutes } from '@run-my-day/core/block';
import { sql } from 'drizzle-orm';
import { boolean, check, index, integer, pgTable, uniqueIndex } from 'drizzle-orm/pg-core';

import {
  createArchivableItemColumns,
  createSignedInUserPolicy,
} from '../database/user-data-table.schema';
import { BLOCK_NAME_INDEX } from './block.domain';

export const block = pgTable(
  'block',
  {
    ...createArchivableItemColumns(),
    bufferMinutes: integer('buffer_minutes').notNull().default(0),
    isRepeating: boolean('is_repeating').notNull().default(false),
    announcesStart: boolean('announces_start').notNull().default(true),
    announcesOverbooked: boolean('announces_overbooked').notNull().default(true),
    announcesWarning: boolean('announces_warning').notNull().default(true),
    announcesEnd: boolean('announces_end').notNull().default(true),
    warningSeconds: integer('warning_seconds').notNull().default(300),
  },
  table => [
    check('block_name_is_nonblank', sql`${table.name} <> ''`),
    check(
      'block_buffer_minutes_is_in_range',
      sql`${table.bufferMinutes} between 0 and ${sql.raw(String(maxBufferMinutes))}`
    ),
    check('block_warning_seconds_is_positive', sql`${table.warningSeconds} > 0`),
    uniqueIndex(BLOCK_NAME_INDEX)
      .on(table.userId, sql`lower(${table.name})`)
      .where(sql`not ${table.isArchived}`),
    index('block_user_id_created_at_sequence_index').on(
      table.userId,
      table.createdAt,
      table.sequence
    ),
    createSignedInUserPolicy(table.userId),
  ]
).enableRLS();
