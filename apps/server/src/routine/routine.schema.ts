import { sql } from 'drizzle-orm';
import { bigint, boolean, check, index, pgTable, text } from 'drizzle-orm/pg-core';

import { createSharedColumns, createSignedInUserPolicy } from '../database/user-data-table.schema';

export const routine = pgTable(
  'routine',
  {
    ...createSharedColumns(),
    sequence: bigint('sequence', { mode: 'number' }).generatedAlwaysAsIdentity(),
    name: text('name').notNull(),
    isArchived: boolean('is_archived').notNull().default(false),
  },
  table => [
    check('routine_name_is_nonblank', sql`${table.name} <> ''`),
    index('routine_user_id_created_at_sequence_index').on(
      table.userId,
      table.createdAt,
      table.sequence
    ),
    createSignedInUserPolicy(table.userId),
  ]
).enableRLS();
