import { sql } from 'drizzle-orm';
import { check, index, pgTable, text } from 'drizzle-orm/pg-core';

import { createSharedColumns, createSignedInUserPolicy } from '../database/user-data-table.schema';

export const task = pgTable(
  'task',
  {
    ...createSharedColumns(),
    title: text('title').notNull(),
  },
  table => [
    check('task_title_is_nonblank', sql`${table.title} <> ''`),
    index('task_user_id_created_at_id_index').on(table.userId, table.createdAt, table.id),
    createSignedInUserPolicy(table.userId),
  ]
).enableRLS();
