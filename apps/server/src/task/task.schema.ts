import { sql } from 'drizzle-orm';
import { check, date, index, pgTable, text, time } from 'drizzle-orm/pg-core';

import { createSharedColumns, createSignedInUserPolicy } from '../database/user-data-table.schema';

export const task = pgTable(
  'task',
  {
    ...createSharedColumns(),
    title: text('title').notNull(),
    dueDate: date('due_date', { mode: 'string' }),
    dueTime: time('due_time', { precision: 0 }),
  },
  table => [
    check('task_title_is_nonblank', sql`${table.title} <> ''`),
    check(
      'task_due_time_has_a_due_date',
      sql`${table.dueTime} is null or ${table.dueDate} is not null`
    ),
    index('task_user_id_created_at_id_index').on(table.userId, table.createdAt, table.id),
    createSignedInUserPolicy(table.userId),
  ]
).enableRLS();
