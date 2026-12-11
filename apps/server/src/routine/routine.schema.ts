import { sql } from 'drizzle-orm';
import { check, index, pgTable, text } from 'drizzle-orm/pg-core';

import { createSharedColumns, createSignedInUserPolicy } from '../database/user-data-table.schema';

export const routine = pgTable(
  'routine',
  {
    ...createSharedColumns(),
    name: text('name').notNull(),
  },
  table => [
    check('routine_name_is_nonblank', sql`${table.name} <> ''`),
    index('routine_user_id_created_at_id_index').on(table.userId, table.createdAt, table.id),
    createSignedInUserPolicy(table.userId),
  ]
).enableRLS();
