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
  },
  table => [
    check('block_name_is_nonblank', sql`${table.name} <> ''`),
    check(
      'block_buffer_minutes_is_in_range',
      sql`${table.bufferMinutes} between 0 and ${sql.raw(String(maxBufferMinutes))}`
    ),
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
